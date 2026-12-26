import {sw} from './southwest.js'
import {southFrontage} from './residence-path.js'
import {promenades} from './bowl-plan.js'

// All road consumers share these centre lines, including both scales of the map.
// The east-facing garage is reached only from the west kerb of this lane.
export const northX=102.5, northHalf=3.45
export const northLane=[[northX,-243],[northX,-322]]
export const ring=[[-101,-243],[128,-243],[156,-231],[187,-198],[197,-178],[197,-79],[197,-20],[191,-9],[147,31],[134,36],[-114,36],[-140,28],[-248,-28],[-256,-40],[-246,-87],[-229,-122],[-158,-244],[-128,-243],[-101,-243]]
export const west=[[-173,11],[-157,-21],[-133,-59],[-109,-97],[-103,-140],[-92,-158],[-92,-243]]
export const diagonal=[[-143,-44],[-235,-97]]
export const southGateDrive=[sw(0,-1),sw(0,80),sw(0,105)]
export const outer=[[-320,-340],[324,-340],[337,174],...southFrontage,[-316,50],[-320,-340]]
export const axis=[[0,-345],[0,-241]]
const gymNorth=[[197,-78],[310,-78]],gymSouth=[[197,-19],[310,-19]]
export const drives=[
  ring,[[-158,-244],[-205,-258],[-318,-258]],
  [[-264,-261],[-264,-322],[204,-322]],[[-264,-322],[-264,-340]],
  [[-93,-245],[-93,-321]],northLane,west,diagonal,southGateDrive,
  gymNorth,gymSouth,[[262,-77],[262,82]],[[86.5,81],[311,81]],outer,axis
]
export const roads=[...drives,...promenades]
export const undashed=new Set([ring,northLane,west,diagonal,southGateDrive,gymNorth,gymSouth,axis])
export const roadRadius=road=>road===outer?9.45:road===northLane?northHalf:promenades.includes(road)?4.47:4.95
