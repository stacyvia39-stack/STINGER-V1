const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, pingInterval: 25000, pingTimeout: 20000 });
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.json({ ok: true, service: "VIBE ARENA" }));

const rooms = new Map();
const games = {
  would: [
    ["Would you rather be able to teleport anywhere or pause time for 10 seconds?","Teleport anywhere","Pause time"],
    ["Would you rather have unlimited free food or unlimited free travel?","Free food","Free travel"],
    ["Would you rather be famous for something amazing or quietly successful?","Famous","Quietly successful"],
    ["Would you rather explore the deepest ocean or outer space?","Deep ocean","Outer space"],
    ["Would you rather give up music for a month or movies for a month?","No music","No movies"],
    ["Would you rather have a rewind button or a fast-forward button for life?","Rewind","Fast-forward"],
    ["Would you rather win a dream holiday or a dream gaming setup?","Dream holiday","Gaming setup"],
    ["Would you rather speak every language or play every instrument?","Every language","Every instrument"]
  ],
  most: ["Who is most likely to laugh at the wrong moment?","Who would survive longest on a reality TV show?","Who is most likely to become famous?","Who gives the best advice in this group?","Who takes the longest to choose what to eat?","Who would plan the best surprise party?","Who is most likely to make everyone laugh without trying?"],
  truth: [["truth","What is one small thing that instantly improves your mood?"],["truth","What skill do you wish you could learn overnight?"],["truth","What is the funniest misunderstanding you've ever had?"],["truth","Which fictional world would you love to visit?"],["dare","Speak like a news reporter for the next 20 seconds."],["dare","Give everyone a creative superhero name."],["dare","Try to say a tongue twister three times."],["dare","Make up a 5-second theme song for the group."]],
  quick: ["Name three things that are blue.","Name three foods you would eat right now.","Name three countries you want to visit.","Name three things you take everywhere.","Name three words that rhyme with 'light'.","Name three things that make a great friend.","Name three animals that can swim."]
};
const cleanName = s => String(s || "").trim().replace(/[<>]/g,"").slice(0,18);
const code = () => crypto.randomBytes(4).toString("base64url").replace(/[-_]/g,"A").slice(0,6).toUpperCase();
function publicRoom(room) {
  return { code: room.code, hostId: room.hostId, status: room.status, game: room.game,
    round: room.round, question: room.question, choices: room.choices,
    players: [...room.players.values()].map(p=>({id:p.id,name:p.name,host:p.id===room.hostId,vote:!!room.votes[p.id]})),
    voteCount: Object.keys(room.votes).length, total: room.players.size };
}
function emitRoom(room) { io.to(room.code).emit("room:update", publicRoom(room)); }
function pick(a) { return a[Math.floor(Math.random()*a.length)]; }
function newQuestion(room) {
  room.round++;
  room.votes = {};
  if (room.game==="would") { const q=pick(games.would); room.question=q[0]; room.choices=[q[1],q[2]]; }
  if (room.game==="most") { room.question=pick(games.most); room.choices=["Vote for a friend"]; }
  if (room.game==="truth") { const q=pick(games.truth); room.question=q[1]; room.choices=[q[0]==="truth"?"Truth answered":"Dare completed","Skip"]; room.gameLabel=q[0].toUpperCase()+" TIME"; }
  if (room.game==="quick") { room.question=pick(games.quick); room.choices=["I did it!","Pass"]; room.gameLabel="QUICK FIRE"; }
  if (room.game==="would") room.gameLabel="WOULD YOU RATHER?";
  if (room.game==="most") room.gameLabel="WHO'S MOST LIKELY?";
}
io.on("connection", socket => {
  socket.on("room:create", ({name}, cb) => {
    name=cleanName(name); if(!name) return cb?.({error:"Enter your name first."});
    let c; do { c=code(); } while(rooms.has(c));
    const room={code:c,hostId:socket.id,players:new Map(),status:"lobby",game:"would",gameLabel:"",round:0,question:"",choices:[],votes:{}};
    room.players.set(socket.id,{id:socket.id,name});
    rooms.set(c,room); socket.join(c); socket.data.room=c;
    cb?.({room:publicRoom(room)});
  });
  socket.on("room:join", ({code:c,name}, cb) => {
    c=String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6); name=cleanName(name);
    const room=rooms.get(c);
    if(!name) return cb?.({error:"Enter your name first."});
    if(!room) return cb?.({error:"Room not found. Check the code with your host."});
    if(room.status!=="lobby") return cb?.({error:"This game has already started."});
    if(room.players.size>=12) return cb?.({error:"This room is full (12 players maximum)."});
    if([...room.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase())) return cb?.({error:"That name is already being used in this room."});
    room.players.set(socket.id,{id:socket.id,name}); socket.join(c); socket.data.room=c;
    cb?.({room:publicRoom(room)}); emitRoom(room);
  });
  socket.on("game:start", ({game}, cb) => {
    const room=rooms.get(socket.data.room);
    if(!room || room.hostId!==socket.id) return cb?.({error:"Only the host can start the game."});
    if(room.players.size<2) return cb?.({error:"At least two players are needed."});
    if(!["would","most","truth","quick"].includes(game)) return cb?.({error:"Choose a valid game."});
    room.game=game; room.status="playing"; room.round=0; newQuestion(room); emitRoom(room); cb?.({ok:true});
  });
  socket.on("game:vote", ({choice}, cb) => {
    const room=rooms.get(socket.data.room);
    if(!room || room.status!=="playing") return cb?.({error:"There is no active round."});
    if(!Number.isInteger(choice) || choice<0 || choice>=room.choices.length) return cb?.({error:"Invalid choice."});
    room.votes[socket.id]=choice; emitRoom(room); cb?.({ok:true});
  });
  socket.on("game:next", cb => {
    const room=rooms.get(socket.data.room);
    if(!room || room.hostId!==socket.id) return cb?.({error:"Only the host can move to the next round."});
    if(room.status!=="playing") return cb?.({error:"The game is not active."});
    if(room.round>=10) { room.status="finished"; emitRoom(room); return cb?.({ok:true,finished:true}); }
    newQuestion(room); emitRoom(room); cb?.({ok:true});
  });
  socket.on("room:back", cb => {
    const room=rooms.get(socket.data.room);
    if(!room || room.hostId!==socket.id) return cb?.({error:"Only the host can return everyone to the lobby."});
    room.status="lobby"; room.round=0; room.question=""; room.choices=[]; room.votes={}; emitRoom(room); cb?.({ok:true});
  });
  socket.on("disconnect", () => {
    const c=socket.data.room, room=rooms.get(c); if(!room)return;
    room.players.delete(socket.id); delete room.votes[socket.id];
    if(!room.players.size){rooms.delete(c);return;}
    if(room.hostId===socket.id) room.hostId=room.players.keys().next().value;
    emitRoom(room);
  });
});
server.listen(PORT,()=>console.log(`VIBE ARENA listening on ${PORT}`));
