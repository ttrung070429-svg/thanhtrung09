const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_PASSWORD = process.env.SITE_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SITE_PASSWORD || !SESSION_SECRET) {
  console.error("Set SITE_PASSWORD and SESSION_SECRET before starting.");
  process.exit(1);
}
const DATA = path.join(__dirname, "data");
const VIDEO_DIR = path.join(DATA, "videos");
const META = path.join(DATA, "videos.json");
fs.mkdirSync(VIDEO_DIR, {recursive:true});
if (!fs.existsSync(META)) fs.writeFileSync(META, "[]");

app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
app.use(express.json({limit:"1mb"}));
app.use(session({
  name:"ttplus.sid", secret:SESSION_SECRET, resave:false, saveUninitialized:false,
  cookie:{ httpOnly:true, sameSite:"lax", secure: process.env.NODE_ENV === "production", maxAge: 7*24*60*60*1000 }
}));
app.use(express.static(path.join(__dirname,"public")));

const readVideos=()=>JSON.parse(fs.readFileSync(META,"utf8"));
const writeVideos=(v)=>fs.writeFileSync(META,JSON.stringify(v,null,2));
const loggedIn=(req,res,next)=>req.session.ok ? next() : res.status(401).json({error:"Please unlock the library first."});

app.post("/api/login",(req,res)=>{
  const pass=String(req.body.password||"");
  const a=Buffer.from(pass), b=Buffer.from(SITE_PASSWORD);
  if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) return res.status(401).json({error:"Mật khẩu chưa đúng."});
  req.session.ok=true; res.json({ok:true});
});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/me",(req,res)=>res.json({ok:!!req.session.ok}));

const storage=multer.diskStorage({
  destination:(req,file,cb)=>cb(null,VIDEO_DIR),
  filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).slice(0,12))
});
const upload=multer({storage,limits:{fileSize:2*1024*1024*1024,files:1}});

app.get("/api/videos",loggedIn,(req,res)=>res.json(readVideos().map(({id,title,size,createdAt,mime})=>({id,title,size,createdAt,mime}))));
app.post("/api/upload",loggedIn,(req,res)=>{
  upload.single("video")(req,res,err=>{
    if(err) return res.status(400).json({error:err.code==="LIMIT_FILE_SIZE"?"Video vượt quá giới hạn 2GB.":err.message});
    if(!req.file) return res.status(400).json({error:"Chưa chọn video."});
    if(!req.file.mimetype.startsWith("video/")) { fs.unlinkSync(req.file.path); return res.status(400).json({error:"Chỉ nhận tệp video."}); }
    const title=String(req.body.title||req.file.originalname).slice(0,120);
    const item={id:path.basename(req.file.filename,path.extname(req.file.filename)),file:req.file.filename,title,size:req.file.size,mime:req.file.mimetype,createdAt:new Date().toISOString()};
    const all=readVideos(); all.unshift(item); writeVideos(all); res.json({ok:true,video:{id:item.id,title:item.title}});
  });
});
app.get("/api/stream/:id",loggedIn,(req,res)=>{
  const item=readVideos().find(v=>v.id===req.params.id);
  if(!item) return res.sendStatus(404);
  const file=path.join(VIDEO_DIR,item.file);
  if(!fs.existsSync(file)) return res.sendStatus(404);
  const stat=fs.statSync(file), range=req.headers.range;
  res.setHeader("Content-Type",item.mime||"video/mp4");
  res.setHeader("Accept-Ranges","bytes");
  res.setHeader("Cache-Control","private, no-store");
  if(!range) { res.setHeader("Content-Length",stat.size); return fs.createReadStream(file).pipe(res); }
  const parts=range.replace(/bytes=/,"").split("-");
  const start=Number(parts[0]), end=parts[1]?Math.min(Number(parts[1]),stat.size-1):stat.size-1;
  if(!Number.isSafeInteger(start)||start<0||start>=stat.size||end<start) return res.status(416).end();
  res.status(206); res.setHeader("Content-Range",`bytes ${start}-${end}/${stat.size}`);
  res.setHeader("Content-Length",end-start+1); fs.createReadStream(file,{start,end}).pipe(res);
});
app.delete("/api/videos/:id",loggedIn,(req,res)=>{
  const all=readVideos(), item=all.find(v=>v.id===req.params.id);
  if(!item) return res.sendStatus(404);
  const file=path.join(VIDEO_DIR,item.file); if(fs.existsSync(file)) fs.unlinkSync(file);
  writeVideos(all.filter(v=>v.id!==item.id)); res.json({ok:true});
});
app.listen(PORT,()=>console.log(`Thành Trung+ running on port ${PORT}`));