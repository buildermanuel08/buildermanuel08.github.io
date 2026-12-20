/* Read the user's earlier Presenter ZIP backup locally; no upload or network. */
(function(root){
'use strict';
const wanted={ta:'Tamil',hi:'Hindi',niv:'English',esv:'English'};
const crcTable=Uint32Array.from({length:256},(_,i)=>{let v=i;for(let k=0;k<8;k++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v>>>0});
function crc32(bytes){let c=0xffffffff;for(let byte of bytes)c=(c>>>8)^crcTable[(c^byte)&255];return (c^0xffffffff)>>>0}
async function readBackup(file){
 if(!file||file.size>80*1024*1024)throw Error('Choose a Presenter backup ZIP under 80 MB.');
 const buffer=await file.arrayBuffer(),u=new Uint8Array(buffer),d=new DataView(buffer);
 const word=(i)=>d.getUint16(i,true),long=(i)=>d.getUint32(i,true);
 let end=-1;for(let p=u.length-22;p>=Math.max(0,u.length-65557);p--)if(long(p)===0x06054b50&&p+22+word(p+20)===u.length){end=p;break}
 if(end<0||word(end+4)!==0||word(end+6)!==0)throw Error('Unsupported or damaged backup ZIP.');
 const entries=word(end+10),cdSize=long(end+12),cd=long(end+16);
 if(entries>10000||cd+cdSize>end)throw Error('Invalid backup directory.');
 const found={},decoder=new TextDecoder('utf-8',{fatal:true});let p=cd;
 for(let i=0;i<entries;i++){
   if(p+46>cd+cdSize||long(p)!==0x02014b50)throw Error('Invalid ZIP directory entry.');
   const flags=word(p+8),method=word(p+10),crc=long(p+16),compressed=long(p+20),size=long(p+24),n=word(p+28),extra=word(p+30),comment=word(p+32),offset=long(p+42);
   if(p+46+n+extra+comment>cd+cdSize)throw Error('Invalid ZIP entry size.');
   const name=decoder.decode(u.subarray(p+46,p+46+n));p+=46+n+extra+comment;
   const match=name.match(/(?:^|\/)(?:dist\/)?data\/(ta|hi|niv|esv)\.json$/);
   if(!match)continue;
   const id=match[1];if(found[id])throw Error('Duplicate edition in backup: '+id);
   if(flags&1||![0,8].includes(method)||size>20*1024*1024||offset+30>cd||long(offset)!==0x04034b50)throw Error('Unsupported edition entry: '+id);
   let start=offset+30+word(offset+26)+word(offset+28),stop=start+compressed;
   if(stop>cd)throw Error('Damaged edition entry: '+id);
   let bytes=u.slice(start,stop);
   if(method===8){
     if(typeof DecompressionStream!=='function')throw Error('ZIP import needs a modern browser. Extract the ZIP and import its JSON files instead.');
     const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[];let total=0;
     try{while(true){let {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>size)throw Error('ZIP entry exceeds declared size.');parts.push(value)}}finally{await reader.cancel().catch(()=>{})}
     bytes=new Uint8Array(total);let pos=0;for(let part of parts){bytes.set(part,pos);pos+=part.length}
   }
   if(bytes.length!==size||crc32(bytes)!==crc)throw Error('Backup verification failed: '+id);
   let x=JSON.parse(decoder.decode(bytes));if(x.meta?.id!==id||x.meta?.language!==wanted[id]||typeof x.meta.name!=='string')throw Error('Unexpected edition metadata: '+id);
   const {books,report}=root.BP.normalizeImport(x);
   if(report.issues.length||report.chapters!==1189)throw Error('Edition has structural issues: '+id);
   found[id]={meta:{id,language:wanted[id],name:x.meta.name,entries:report.count,chapters:report.chapters,blank:report.blanks},books};
 }
 if(Object.keys(found).length!==4)throw Error('Backup must contain the four Presenter JSON editions. Choose Bible-Presenter-source-fixed.zip.');
 return ['ta','niv','esv','hi'].map(id=>found[id]);
}
root.BPRestore={readBackup};if(typeof module!=='undefined')module.exports=root.BPRestore;
})(typeof globalThis!=='undefined'?globalThis:this);
