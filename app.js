const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const socket=io();let room=null,myName="",isHost=false,sound=true,shownRound=0;
const labels={would:"WOULD YOU RATHER?",most:"WHO'S MOST LIKELY?",truth:"TRUTH OR DARE",quick:"QUICK FIRE"};
function show(id){$$('.screen').forEach(s=>s.classList.toggle('active',s.id===id))}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function beep(f=550){if(!sound)return;try{let c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.value=.035;o.start();o.stop(c.currentTime+.07)}catch{}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function askName(){let n=prompt("What name should your friends see?");if(n===null)return null;n=n.trim().slice(0,18);if(!n){toast("Please enter a name.");return null}myName=n;return n}
function roomUpdated(r){room=r;isHost=room.hostId===socket.id;renderLobby();if(room.status==="lobby")show("lobby");if(room.status==="playing"){show("play");renderGame()}if(room.status==="finished"){show("result");renderResult()}}
$('#createRoom').onclick=()=>{let n=askName();if(!n)return;socket.emit("room:create",{name:n},res=>{if(res.error)return toast(res.error);room=res.room;roomUpdated(room);beep(700)})};
$('#showJoin').onclick=()=>{show("join");$('#joinError').textContent=""};
$('#joinForm').onsubmit=e=>{e.preventDefault();let n=askName();if(!n)return;let c=$('#joinCode').value.trim().toUpperCase();socket.emit("room:join",{name:n,code:c},res=>{if(res.error){$('#joinError').textContent=res.error;return}room=res.room;roomUpdated(room);beep(700)})};
$('#joinCode').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));
function renderLobby(){
 $('#roomCode').textContent=room.code;$('#lobbyCount').textContent=room.total+'/12';
 $('#lobbyPlayers').innerHTML=room.players.map((p,i)=>`<div class="lobby-player"><span class="player-avatar">${['😎','🤩','🦊','🐼','🐸','🦄','🐯','🐙','🐻','🐨','🐵','🐱'][i%12]}</span><span>${esc(p.name)} ${p.id===socket.id?'<small>(you)</small>':''}</span>${p.host?'<b class="host-badge">HOST</b>':''}</div>`).join('');
 $('#hostControls').hidden=!isHost;$('#lobbyHint').textContent=isHost?'Choose a game, then start when your friends have joined.':'Waiting for the host to start the game…';
}
$('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(room.code);toast("Room code copied! Send it to your friends.")}catch{toast("Your room code is "+room.code)}};
$('#startOnline').onclick=()=>socket.emit("game:start",{game:$('#gameSelect').value},r=>{if(r.error)toast(r.error)});
function renderGame(){
 const me=room.players.find(p=>p.id===socket.id),voted=!!me?.vote;
 $('#roundLabel').textContent='ROUND '+String(room.round).padStart(2,'0');$('#onlineCount').textContent=room.total+' PLAYERS ONLINE';
 $('#gameLabel').textContent=room.gameLabel||labels[room.game];$('#turnLabel').textContent=voted?'YOUR VOTE IS LOCKED IN':'EVERYONE: TAKE YOUR TURN';
 $('#question').textContent=room.question;
 $('#choices').innerHTML=room.choices.map((c,i)=>`<button class="choice ${room.votes?.[socket.id]===i?'selected':''}" data-vote="${i}" ${voted?'disabled':''}>${esc(c)}<small>${room.game==='most'?'TAP TO VOTE':'CHOOSE THIS'}</small></button>`).join('');
 $('#choices').querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>socket.emit("game:vote",{choice:+b.dataset.vote},r=>{if(r.error)toast(r.error);else beep(650)}));
 $('#voteStatus').textContent=`${room.voteCount} of ${room.total} players have responded`;
 $('#nextQuestion').hidden=!isHost;$('#nextQuestion').textContent=room.round>=10?'Finish game →':'Next round →';
}
$('#nextQuestion').onclick=()=>socket.emit("game:next",r=>{if(r.error)toast(r.error)});
function renderResult(){$('#resultText').textContent=`Your group played ${room.round} rounds. Thanks for bringing the vibes!`;$('#scoreBoard').innerHTML=room.players.map(p=>`<div class="score-row"><span>${esc(p.name)}</span><b>${p.vote?'Joined in':'Played along'}</b></div>`).join('')}
$('#backLobby').onclick=()=>socket.emit("room:back",r=>{if(r.error)toast(r.error)});
$('#leaveLobby').onclick=()=>{socket.disconnect();location.reload()};
$('#leaveGame').onclick=()=>{if(confirm("Leave this game room?")){socket.disconnect();location.reload()}};
$$('[data-home]').forEach(b=>b.onclick=()=>show('home'));
$('#soundToggle').onclick=()=>{sound=!sound;$('#soundToggle').textContent=sound?'♫':'♪';toast(sound?'Sound on':'Sound off')};
socket.on("room:update",roomUpdated);
socket.on("connect_error",()=>toast("Connection problem. Refresh and try again."));
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('/sw.js').catch(()=>{});
