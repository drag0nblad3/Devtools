// Within-host parasite burden consumes existing host material, reproduction
// and shedding partition the acquired mass. Host mortality is a proposal.
export function parasiteLoadStep({hostMass,parasiteMass,attackRate,halfSaturation,efficiency,shedding,mortality,minimumHostMass=0}){
 const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
 if(![hostMass,parasiteMass,attackRate,halfSaturation,minimumHostMass].every(qty)||halfSaturation<=0||![efficiency,shedding,mortality].every(ratio)||shedding+mortality>1)throw Error("invalid parasite load");
 const consumed=Math.min(hostMass,parasiteMass*attackRate*(hostMass/(hostMass+halfSaturation))),gain=consumed*efficiency;
 const shed=parasiteMass*shedding,dead=parasiteMass*mortality,nextHost=hostMass-consumed,nextParasite=parasiteMass+gain-shed-dead,waste=consumed-gain+dead;
 return {hostMass:nextHost,parasiteMass:Math.max(0,nextParasite),shed,waste,hostFailure:nextHost<minimumHostMass,residual:hostMass+parasiteMass-nextHost-nextParasite-shed-waste};
}
