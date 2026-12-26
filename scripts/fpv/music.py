"""Offline analysis for the campus FPV edit. Run python scripts/fpv/music.py.

FFmpeg decodes the specified local recording to RAM. There is no audio output.
Use --ffmpeg PATH to override the known local executable. NumPy and SciPy only.
Times use the first gapless decoded sample as zero, without MP3 encoder delay.
"""
from pathlib import Path
from hashlib import sha256
import argparse
import json
import math
import subprocess
import numpy as np
from scipy import signal
from scipy.fft import rfft, rfftfreq

ROOT = Path(__file__).resolve().parents[2]
TRACK = ROOT / "阿布学长 - We Never(Vibe知识大赏).mp3"
FFMPEG = (Path.home() / "Documents/Codex/2026-12-19/new-chat/work/aerial-ffmpeg/"
          "imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe")
DEST = ROOT / "output/fpv/music_analysis.json"
SR = 44100
FFT = 1024
HOP = 110
BANDS = [(0, 160), (160, 1600), (1600, 5000), (5000, 11025)]
TITLES = ["引子", "第一段强拍", "主高潮再现", "间奏", "第二轮推进", "第二轮推进再现", "尾声"]
SUBTITLES = [
    "引子展开", "高频退去", "第一轮重拍", "第一处滚奏", "主高潮再现", "第二处滚奏",
    "回落", "间奏收窄", "节拍重新推进", "第三处滚奏", "第二轮再现", "第四处滚奏",
    "引子回归", "尾声收束",
]


def sec(x):
    return round(float(x), 7)


def db(power):
    return round(10 * math.log10(max(float(power), 1e-12)), 3)


def analyse(filename, ffmpeg):
    data = subprocess.check_output([
        str(ffmpeg), "-nostdin", "-v", "error", "-i", str(filename), "-map", "0:a:0",
        "-ac", "2", "-ar", str(SR), "-f", "f32le", "pipe:1",
    ])
    pcm = np.frombuffer(data, dtype="<f4").reshape(-1, 2)
    if not np.all(np.isfinite(pcm)):
        raise ValueError("Non-finite decoded sample")
    duration = len(pcm) / SR
    # Equal-power mono is used for onset timing only. RMS, peaks and all
    # energy envelopes below are measured from the original decoded stereo.
    mono = np.sum(pcm * np.float32(2 ** -.5), axis=1)
    samples = signal.resample_poly(mono, 1, 2)
    frames = np.lib.stride_tricks.sliding_window_view(samples, FFT)[::HOP]
    time = (np.arange(len(frames)) * HOP + FFT / 2) / (SR / 2)
    freq = rfftfreq(FFT, 2 / SR)
    spectrum = abs(rfft(frames * signal.windows.hann(FFT).astype(np.float32), axis=1))
    logmag = np.log1p(3 * spectrum)
    flux = np.maximum(0, np.diff(logmag, axis=0, prepend=logmag[:1]))
    onset = np.zeros(len(time), np.float32)
    power = []
    for lo, hi in BANDS:
        band = (freq >= lo) & (freq < hi)
        envelope = flux[:, band].mean(axis=1)
        onset += envelope / max(np.std(envelope), 1e-8)
        power.append((spectrum[:, band] ** 2).sum(axis=1))
    power = np.stack(power, axis=1)
    del logmag, flux, spectrum

    # Estimate the pulse from a comb of 16 autocorrelation lags. The tempo
    # range selects the quarter-note interpretation over half and double time.
    fps = SR / (2 * HOP)
    diff = onset - onset.mean()
    ac = signal.correlate(diff, diff, method="fft")[len(diff)-1:]
    ac = ac / ac[0]
    tempo = np.arange(80, 156, .002)
    lag = 60 * fps / tempo
    score = sum(.9 ** (k-1) * np.interp(k * lag, np.arange(len(ac)), ac)
                for k in range(1, 17))
    coarse = tempo[np.argmax(score)]
    peaks = signal.find_peaks(onset, distance=25)[0]
    selected = peaks[onset[peaks] > np.quantile(onset, .97)]
    # Strong transients also occur on eighth notes. A circular phase followed
    # by a robust clock fit avoids quantisation drift over the full recording.
    omega = 2 * np.pi * coarse / 30
    phase = np.angle(np.average(np.exp(1j * omega * time[selected]),
                                weights=onset[selected] ** 2)) / omega
    tick = np.rint((time[selected] - phase) * coarse / 30)
    for _ in range(3):
        half, start = np.polyfit(tick, time[selected], 1, w=onset[selected] ** 2)
        mask = abs((half * tick + start) - time[selected]) <= .026
        selected, tick = selected[mask], tick[mask]
    residual = abs(time[selected] - half * tick - start)
    beat = 2 * half
    bpm = 60 / beat
    # First downbeat and 4/4 phrasing inferred from the first attack, the
    # eighth-note accent pattern and repeated eight-bar changes in this track.
    beats = np.arange(start, duration, beat)
    bars = beats[::4]
    if not (0 <= start < .15 and len(beats) == 224 and len(bars) == 56):
        raise ValueError("Grid no longer matches the 56-bar source recording")
    ends = np.r_[bars, duration]
    stereo_power = np.mean(pcm ** 2, axis=1)
    total = np.r_[0, np.cumsum(stereo_power, dtype=np.float64)]

    def rms(a, b):
        lo, hi = max(0, round(a * SR)), min(len(pcm), round(b * SR))
        return db((total[hi] - total[lo]) / max(1, hi - lo))

    def stats(a, b):
        lo, hi = np.searchsorted(time, (a, b))
        band_power = power[lo:hi].sum(axis=0, dtype=np.float64)
        band_power /= max(band_power.sum(), 1e-10)
        return {"start": sec(a), "end": sec(b), "rms_dbfs": rms(a, b),
                "low_share": sec(band_power[0]), "high_share": sec(band_power[2:].sum()),
                "mean_flux": round(float(np.mean(onset[lo:hi])), 4)}

    bar_stats = [dict(bar=i+1, **stats(t, ends[i+1])) for i, t in enumerate(bars)]
    beat_stats = []
    for i, t in enumerate(beats):
        lo, hi = np.searchsorted(time, [t-.05, t+.05])
        j = lo + int(np.argmax(onset[lo:hi]))
        beat_stats.append({
            "beat": i+1, "bar": i//4+1, "in_bar": i%4+1,
            "time": sec(t), "frame_30": round(30*t), "attack_time": sec(time[j]),
            "strength": round(float(onset[j]/onset.max()), 5),
            "rms_dbfs": rms(t, min(t+beat, duration)),
        })
    # Visual phrasing is specific to this arrangement. The long sections
    # repeat every eight bars. Finer breaks mark bars with high-frequency
    # dropouts or drum fills, not an automatic claim about lyrics or genre.
    sections = [dict(name=label, first_bar=8*i+1, last_bar=8*i+8,
                     **stats(0 if i == 0 else ends[8*i], ends[8*i+8]))
                for i, label in enumerate(TITLES)]
    events = [0, 5, 8, 15, 16, 23, 24, 29, 32, 39, 40, 47, 48, 53, 56]
    detail = [dict(name=title, first_bar=i+1, last_bar=j,
                   **stats(0 if i == 0 else ends[i], ends[j]))
              for title, i, j in zip(SUBTITLES, events, events[1:])]
    # No AGC. The short envelope is useful for easing a camera or cueing a
    # cut without treating the strongest single transient as the climax.
    energy = [{"time": sec(t), "rms_dbfs": rms(t, t+.1)}
              for t in np.arange(0, duration, .05)]
    values = np.asarray([e["rms_dbfs"] for e in energy])
    floor, ceiling = np.percentile(values, (5, 95))
    for item in energy:
        item["relative"] = round(float(np.clip(
            (item["rms_dbfs"] - floor) / (ceiling - floor), 0, 1)), 4)
    highest = max(bar_stats, key=lambda v: v["rms_dbfs"])
    return {
        "source": filename.name, "sha256": sha256(filename.read_bytes()).hexdigest(),
        "duration": duration, "sample_rate": SR, "sample_frames": len(pcm), "channels": 2,
        "shot_frames_30fps": round(duration*30), "bpm": sec(bpm),
        "meter": "4/4", "first_beat": sec(start), "beat_interval": round(float(beat), 10),
        "bar_interval": round(float(4*beat), 10),
        "timing": {"origin": "first gapless decoded sample, seconds",
                   "quarter_note_search_bpm": [80, 156], "coarse_bpm": sec(coarse),
                   "window": FFT, "hop": HOP, "analysis_hz": SR//2,
                   "inlier_attacks": len(selected),
                   "median_abs_error_ms": round(float(np.median(residual)*1000), 3),
                   "p95_abs_error_ms": round(float(np.percentile(residual, 95)*1000), 3),
                   "interpretation": "Meter and section roles are inferred. Grid beats can occur in a rest."},
        "stereo_rms_dbfs": rms(0, duration), "stereo_sample_peak_dbfs": db(abs(pcm).max()**2),
        "beats": [sec(t) for t in beats], "downbeats": [sec(t) for t in bars],
        "beat_stats": beat_stats, "bar_stats": bar_stats, "sections": sections,
        "phrases": detail,
        "climax": {"start": sec(ends[8]), "end": sec(ends[24]),
                   "loudest_bar": highest, "loudest_100ms": max(energy, key=lambda e:e["rms_dbfs"]),
                   "drum_fill_starts": [sec(ends[j]) for j in [15, 23, 39, 47]]},
        "energy_meta": {"window": .1, "hop": .05, "time_reference": "start",
                        "unit": "stereo RMS dBFS, not LUFS",
                        "relative_range_dbfs": [round(float(floor), 3), round(float(ceiling), 3)],
                        "low_share": "fraction of mono spectral power below 160 Hz",
                        "high_share": "fraction of mono spectral power at 1600–11025 Hz"},
        "energy": energy,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", type=Path, default=FFMPEG)
    args = parser.parse_args()
    result = analyse(TRACK, args.ffmpeg)
    payload = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False)
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(payload + "\n", encoding="utf-8")
    print(DEST, result["duration"], result["bpm"], result["first_beat"], result["timing"])

