// 在浏览器本地读取，所有导入内容按纯文本显示。
window.readQuestions=async file=>{
 const ext=file.name.split('.').pop().toLowerCase(),bytes=new Uint8Array(await file.arrayBuffer())
 if(bytes.length>12e6)throw Error('请将文件拆分到 12 MB 以内')
 let raw=new TextDecoder().decode(bytes), rows=[],types=['单选','多选','判断','填空']
 if(['docx','xlsx'].includes(ext)){
  let size=0
  const files=fflate.unzipSync(bytes,{filter:e=>{
   if(!/^(word\/document|xl\/sharedStrings|xl\/worksheets\/sheet1)\.xml$/.test(e.name))return false
   if((size+=e.originalSize)>32e6)throw Error('文件解压后过大')
   return true
  }})
  const xml=k=>new DOMParser().parseFromString(new TextDecoder().decode(files[k]),'application/xml')
  const tags=(el,n)=>Array.from(el.getElementsByTagNameNS('*',n))
  const txt=el=>tags(el,'t').map(t=>t.textContent).join('')
  if(ext==='docx')raw=tags(xml('word/document.xml'),'p').map(txt).join('\n')
  else{
   let ss=tags(xml('xl/sharedStrings.xml'),'si').map(txt)
   rows=tags(xml('xl/worksheets/sheet1.xml'),'row').map(r=>{
    let a=[]
    for(let c of tags(r,'c')){
     const pos=(c.getAttribute('r')||'').match(/^([A-Z])\d+$/)
     if(!pos)continue
     let v=tags(c,'v')[0]?.textContent||''
     a[pos[1].charCodeAt(0)-65]=c.getAttribute('t')==='s'?ss[+v]:c.getAttribute('t')==='inlineStr'?txt(c):v
    }
    return a
   })
  }
 }else if(['csv','tsv'].includes(ext)){
  if(raw.includes('�'))raw=new TextDecoder('gb18030').decode(bytes)
  let delim=ext==='tsv'?'\t':',', row=[],s='',quoted=false
  raw=raw.replace(/\r\n?/g,'\n')+'\n'
  for(let i=0;i<raw.length;i++){
   let x=raw[i]
   if(x==='"'){if(quoted&&raw[i+1]==='"'){s+='"';i++}else quoted=!quoted}
   else if(!quoted&&(x===delim||x==='\n')){row.push(s.trim());s='';if(x==='\n'){rows.push(row);row=[]}}
   else s+=x
  }
  if(quoted)throw Error('CSV 引号未闭合')
 }
 let data=[]
 if(rows.length){
  let headers=rows.shift().map(x=>x.trim().replace(/^选项([A-H])$/,'$1'))
  for(let a of rows)if(a.some(x=>x?.trim()))data.push(Object.fromEntries(headers.flatMap((h,i)=>[[h,a[i]||'']])))
 }else if(ext==='json'){
  const v=JSON.parse(raw);data=Array.isArray(v)?v:v.questions
 }else if(['txt','md','docx'].includes(ext)){
  let chapter='未分章',type='',r,key
  for(let l of raw.split(/\r?\n/)){
   l=l.trim().replace(/^#+\s*/,'');if(!l)continue
   let m
   if(m=l.match(/^章节[：:]\s*(.+)/)){chapter=m[1];r=null}
   else if(m=l.match(/^(?:[一二三四]、)?(单选|多选|判断|填空)题?$/))type=m[1]
   else if(m=l.match(/^(?:(?:\d+[.、．]\s*)?【(单选|多选|判断|填空)题?】|\d+[.、．]|题干[:：])\s*(.+)/)){
    r={chapter,type:m[1]||type,question:m[2]};key='question';data.push(r)
   }else if(r&&(m=l.match(/^([A-H]|参考答案|答案|解析)[.、．:：]\s*(.+)/))){
    key=m[1].replace('参考答案','答案');r[key]=m[2]
   }else if(r)r[key]+=l
   else throw Error('无法识别开头，请参照 TXT 示例标注题型和题号')
  }
 }else throw Error('请选择支持的文件格式，并检查工作表')
 if(!Array.isArray(data)||!data.length||data.length>10000)throw Error('请提供 1 至 10000 道题')
 const errors=[],items=[]
 for(let [i,r] of data.entries()){
  try{
   let str=x=>String(x??'').trim(),type=typeof r.type==='number'?r.type:types.indexOf(str(r.type||r.题型).replace(/题$/,'')),
    chapter=str(r.chapter??r.章节)||'未分章',question=str(r.question||r.题干||r.题目),explanation=str(r.explanation||r.解析),
    options=r.options??Array.from('ABCDEFGH',k=>str(r[k])),answer=str(r.answer??r.答案)
   if(!question||!answer||!types[type])throw Error('缺少题干、正确题型或答案')
   if(type<2){
    options=options.map(str);while(options.length&&!options.at(-1))options.pop()
    answer=answer.toUpperCase().replace(/[\s,，、;；|]+/g,'')
    if(options.length<2||options.length>8||options.includes('')||!new RegExp('^[A-'+String.fromCharCode(64+options.length)+']+$').test(answer)||new Set(answer).size!==answer.length||(type===0?answer.length!==1:answer.length<2))throw Error('请核对选项和答案字母')
    answer=[...answer].sort().join('')
   }else{
    options=[]
    if(type===2){
     answer=/^(对|正确|是|T|true|1|√|✓)$/i.test(answer)?'正确':/^(错|错误|否|F|false|0|×|✗)$/i.test(answer)?'错误':''
     if(!answer)throw Error('判断题请用正确或错误')
    }
   }
   items.push({chapter,type,question,options,answer,explanation,number:i+1})
  }catch(e){errors.push('第 '+(i+1)+' 条 · '+e.message)}
 }
 return {items,errors}
}
