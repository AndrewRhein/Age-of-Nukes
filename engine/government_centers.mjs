// Existing paid civilian era progression, in an explicitly selected local
// Standard Solo rule. Keep historical headquarters/Town Center IDs and all
// existing queue, receipt, victory and primary-seat rebuilding semantics.
import {localGovernmentCenters} from './local_playtest_rules.mjs'

export const completedGovernment=(a,i)=>!!a&&a.i===i&&a.hp>0&&!a.build&&!a.plan&&(a.k==='hq'||a.k==='townCenter')
export const canSubmitEra=(w,p,a)=>localGovernmentCenters(w.room)?completedGovernment(a,p.id):a.k==='hq'

// AI reservation and submission use the same deterministic center. Preserve
// the primary seat when completed; otherwise the oldest finished expansion.
// The ordinary submit path still checks queue, affordability and global study
// deduplication. This selector never issues a command or changes state.
export function governmentEraSite(w,p){
 if(!localGovernmentCenters(w.room))return p.hq
 if(completedGovernment(p.hq,p.id))return p.hq
 let chosen=null
 for(const a of w.owned)if(a.k==='townCenter'&&completedGovernment(a,p.id)&&(!chosen||a.id<chosen.id))chosen=a
 return chosen
}
