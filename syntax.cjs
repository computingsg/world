const vm=require('node:vm'),fs=require('node:fs');
let errors=[];
JSON.parse(fs.readFileSync(0,'utf8')).forEach(([moduleMode,src],i)=>{
  try {
    if(moduleMode) new vm.SourceTextModule(src);
    else {
      try { new vm.Script(src,{filename:'resource.js'}); }
      catch(e) {
        if(/import statement|export|import.meta/.test(e.message))new vm.SourceTextModule(src);
        else throw e;
      }
    }
  }catch(e){errors.push([i,e.message,Number((/resource\.js:(\d+)/.exec(e.stack)||[])[1]||1)-1])}
});
process.stdout.write(JSON.stringify(errors));
