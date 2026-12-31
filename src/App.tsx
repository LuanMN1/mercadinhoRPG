import { useState, useEffect, useRef } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, setPersistence, inMemoryPersistence } from 'firebase/auth';
import { getFirestore, doc, getDoc, collection, onSnapshot, setDoc, deleteDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { ArrowRight, BadgeCheck, BookUser, Boxes, BriefcaseBusiness, ClipboardList, Eye, EyeOff, FileText, HeartPulse, LockKeyhole, LogOut, Package, Search, ShieldCheck, ShoppingBasket, Sparkles, UserRound, Users, Swords, ScrollText, Maximize, Minimize, Trash2 } from 'lucide-react';
import { auth, db, firebaseConfig } from './services/firebase';

type Screen = 'login' | 'player' | 'master';
type SheetTab = 'principal' | 'atributos' | 'pericias' | 'habilidades' | 'inventario' | 'guias' | 'historico';
type AccountRow = { id:string; username:string; playerName?:string; role:string; sheetActive?:boolean; characterName?:string; character?:any };
type PreviewProfile = {name:string; playerName?:string; className:string; race:string; origin:string; sector:string; role:string; hp:number; hpMax:number; sanity:number; sanityMax:number; description?:string; photo?:string; attributes?:Record<string,number>};

// O login usa um e-mail interno derivado do nome de usuário; o jogador nunca precisa informar e-mail.
const MASTER_UID = 'vcIQLg5XBtguLS0slkRMPVTXozF3';
function usernameEmail(username: string) { return `${username}@hypermercado.app`; }

const ORIGINS = [
  {name:'Ex-atendente de fast-food',trait:'Pedido complicado',description:'Já trabalhou atendendo clientes famintos e estressados. Aprendeu a lidar com reclamações e pessoas difíceis.',bonus:'Recebe +1 em testes para lidar com clientes irritados.'},
  {name:'Filho de funcionário',trait:'De casa',description:'Cresceu frequentando o mercado porque algum familiar trabalhava ali. Conhece alguns funcionários e já está acostumado com o ambiente.',bonus:'Recebe +1 em testes para reconhecer funcionários ou encontrar lugares conhecidos.'},
  {name:'Fã de tecnologia',trait:'Curioso',description:'Sempre gostou de computadores, aparelhos eletrônicos e novidades tecnológicas.',bonus:'Recebe +1 em testes para mexer em aparelhos desconhecidos.'},
  {name:'Ex-mecânico',trait:'Gambiarra',description:'Já trabalhou consertando máquinas e equipamentos. Não tem medo de colocar a mão na massa.',bonus:'Recebe +1 em testes para improvisar pequenos consertos.'},
  {name:'Pessoa antissocial',trait:'Me deixa quieto',description:'Prefere ficar longe de conversas e interações desnecessárias. Não gosta muito de gente, principalmente de clientes.',bonus:'Recebe +1 em testes para resistir a provocações ou distrações sociais.'},
  {name:'Ex-cozinheiro',trait:'Olho na validade',description:'Passou anos trabalhando em cozinhas e aprendeu a reconhecer ingredientes, alimentos e produtos estragados.',bonus:'Recebe +1 em testes para identificar alimentos estragados ou ingredientes.'},
  {name:'Pessoa curiosa',trait:'O que é isso?',description:'Tem o costume de mexer em tudo e descobrir como as coisas funcionam, mesmo quando não deveria.',bonus:'Recebe +1 em testes para investigar objetos desconhecidos.'},
  {name:'Funcionário de confiança',trait:'Pode deixar comigo',description:'É conhecido por ser responsável e cumprir suas tarefas. Os superiores costumam confiar nele.',bonus:'Recebe +1 em testes para conseguir ajuda de outros funcionários.'},
  {name:'Ex-vendedor ambulante',trait:'Promoção imperdível',description:'Já vendeu de tudo um pouco nas ruas e aprendeu a conversar com qualquer tipo de pessoa.',bonus:'Recebe +1 em testes para convencer ou negociar.'},
  {name:'Pessoa desastrada',trait:'Foi sem querer',description:'Tem um talento impressionante para derrubar coisas, tropeçar e causar pequenos acidentes.',bonus:'Recebe +1 em testes para improvisar uma solução depois de um acidente.'},
  {name:'Funcionário recém-demitido',trait:'Nunca mais',description:'Foi dispensado de outro emprego e conseguiu uma vaga nesse mercado. Ainda guarda algumas mágoas da antiga empresa.',bonus:'Recebe +1 em testes para reconhecer situações de abuso ou exploração no trabalho.'},
  {name:'Entusiasta da natureza',trait:'Naturalista',description:'Gosta de plantas, animais e ambientes naturais. Ficou interessado em trabalhar justamente pela decoração ecológica do mercado.',bonus:'Recebe +1 em testes para identificar plantas ou animais.'},
  {name:'Ex-entregador de aplicativo',trait:'Sem perder tempo',description:'Passava o dia inteiro andando de um lado para o outro, carregando pedidos e procurando endereços.',bonus:'Recebe +1 em testes para encontrar caminhos ou transportar objetos.'},
  {name:'Pessoa extremamente organizada',trait:'Cada coisa no seu lugar',description:'Gosta de tudo no lugar certo e não suporta bagunça. Provavelmente já reclamou de uma prateleira desorganizada.',bonus:'Recebe +1 em testes para organizar ou localizar objetos.'},
  {name:'Funcionário azarado',trait:'Não é novidade',description:'Parece que todos os problemas do estabelecimento acontecem justamente quando está trabalhando. Já se acostumou com o caos.',bonus:'Recebe +1 em testes para manter a calma diante de imprevistos.'},
];
;

const CLASSES = [
  {name:'Místico de TikTok',description:'Aquele que acredita que o universo está sempre tentando mandar algum sinal. Vive falando sobre energias, cristais, signos e espiritualidade. Para ele, nenhum problema é realmente um problema, é apenas uma energia negativa precisando ser equilibrada. Provavelmente vai tentar fazer uma meditação enquanto o mercado pega fogo.',trait:'Energia de cristal',ability:'Uma vez por cena, o Místico pode tentar acalmar, convencer ou tranquilizar alguém usando uma frase mística, conselho espiritual ou papo sobre energias. Se a pessoa entrar na conversa, o mestre pode conceder +1 em um teste social relacionado à interação. O efeito depende da situação e da reação do alvo.'},
  {name:'Cachaceiro',description:'Uma pessoa que já passou por tantas situações duvidosas que dificilmente alguma coisa consegue surpreendê-la. Tem histórias que ninguém acredita, conhece todo tipo de gente e parece ter um estômago feito de concreto. Não se sabe exatamente como chegou até ali, mas provavelmente foi seguindo uma garrafa.',trait:'Já vi coisa pior',ability:'Uma vez por cena, o Cachaceiro recebe +1 em um teste para resistir a tontura, enjoo, dor de cabeça ou situações semelhantes. Além disso, pode tentar vomitar em alguém durante uma situação de interação ou combate. Caso consiga atingir a pessoa, o alvo fica enojado, recebendo -1 no próximo teste. O mestre decide se a situação permite essa ação.'},
  {name:'Conspiracionista',description:'Nada é por acaso. Promoções, câmeras, funcionários e até a disposição dos produtos fazem parte de algum plano secreto. Está sempre investigando alguma coisa e criando teorias que parecem completamente absurdas, mas que, de alguma forma, podem acabar fazendo sentido.',trait:'Eu sabia!',ability:'Uma vez por cena, o Conspiracionista pode analisar uma situação suspeita e fazer ao mestre uma pergunta simples sobre algum detalhe estranho, objeto, comportamento ou acontecimento da cena. O mestre deve fornecer uma pista verdadeira, mas não necessariamente revelar toda a resposta.'},
  {name:'Malandro',description:'Especialista em encontrar uma saída, mesmo quando não existe uma. Tem uma lábia impressionante, sabe convencer os outros e dificilmente perde uma oportunidade de conseguir alguma vantagem. Se existe uma maneira de escapar de uma situação complicada sem fazer esforço, pode ter certeza de que ele vai tentar.',trait:'Lábia de vendedor',ability:'Uma vez por cena, o Malandro recebe +1 em um teste para blefar, convencer, enrolar ou negociar com alguém. Pode tentar transformar uma situação desfavorável em uma oportunidade, desde que consiga apresentar uma conversa minimamente convincente.'},
  {name:'Maconheiro',description:'A tranquilidade em pessoa. Mesmo diante de uma situação completamente desesperadora, parece estar vivendo em outro planeta. Tem pensamentos profundos nos momentos mais aleatórios, esquece o que estava fazendo e acredita que quase todos os problemas poderiam ser resolvidos se as pessoas simplesmente relaxassem um pouco.',trait:'De boa',ability:'Uma vez por cena, o Maconheiro pode tentar manter a calma diante de uma situação estressante, recebendo +1 em um teste para resistir ao medo, nervosismo ou pressão emocional. Além disso, pode assoprar a fumaça do seu Backzão na direção de outra pessoa, tentando deixá-la mais tranquila ou distraída. Se funcionar, o alvo recebe +1 em um teste para manter a calma ou perde a concentração momentaneamente, a critério do mestre.'},
  {name:'Maromba',description:'A academia não é apenas um hobby, é praticamente sua religião. Vive falando sobre músculos, suplementos, proteínas e treinos. Acredita que qualquer obstáculo pode ser superado com força física e que carregar um pacote de arroz de 20 kg é apenas mais um aquecimento.',trait:'Força no shape',ability:'Uma vez por cena, o Maromba recebe +1 em um teste relacionado à força física. Pode utilizar essa habilidade para empurrar objetos pesados, carregar caixas, abrir algo emperrado ou realizar algum esforço físico que exija bastante força.'},
  {name:'CLT Sofredor',description:'Um guerreiro que já perdeu a vontade de viver na primeira segunda-feira de trabalho. Acostumado com cobranças, chefes insuportáveis e tarefas intermináveis, desenvolveu uma resistência emocional invejável. Seu maior sonho é chegar ao fim do expediente e nunca mais ouvir a frase "só mais uma coisinha".',trait:'Hora extra',ability:'Uma vez por sessão, depois de falhar em um teste relacionado a trabalho, esforço físico, tarefas repetitivas ou situações cansativas, o CLT Sofredor pode repetir a rolagem. Deve ficar com o novo resultado, mesmo que seja pior que o anterior. Afinal, o trabalhador brasileiro nunca desiste, só reclama.'},
  {name:'Paranoico',description:'Nunca está completamente tranquilo. Sempre acha que tem alguma coisa errada, que alguém está observando ou que existe uma ameaça escondida em algum lugar. Pode parecer exagerado, mas sua mania de desconfiar de tudo às vezes acaba sendo bastante útil. Afinal, alguém precisa perceber que aquela geladeira está se mexendo sozinha.',trait:'Olhos nas costas',ability:'Uma vez por cena, o Paranoico pode receber +1 em um teste de percepção, investigação ou atenção para identificar perigos, perceber movimentos suspeitos ou notar algo estranho no ambiente. Afinal, ele pode ser paranoico, mas isso não significa que esteja sempre errado.'},
  {name:'Repositor',description:'Conhece cada corredor, prateleira e depósito como a palma da própria mão. É praticamente um GPS humano de supermercado. Tem experiência carregando caixas, organizando mercadorias e lidando com clientes que colocam produtos congelados na seção de limpeza. Não existe estoque que consiga esconder alguma coisa dele.',trait:'Conhece os corredores',ability:'Por já conhecer muito bem a organização de mercados e estoques, o Repositor recebe +3 em testes para localizar produtos, encontrar objetos escondidos entre mercadorias, organizar prateleiras ou alcançar itens em locais difíceis. Essa habilidade só funciona em ambientes que ele consiga reconhecer como um mercado ou estoque.'},
  {name:'Etiquetador',description:'Um verdadeiro fiscal dos preços. Não consegue olhar para uma prateleira sem perceber uma etiqueta torta ou um valor incorreto. Tem um olhar extremamente atento para detalhes e provavelmente seria capaz de descobrir um grande mistério apenas comparando dois códigos de barras. Seu maior inimigo é encontrar um produto sem preço.',trait:'Preço errado?',ability:'Uma vez por cena, o Etiquetador recebe +2 em um teste para identificar pequenos detalhes, alterações, números, etiquetas, códigos de barras ou inconsistências em objetos e documentos. Seu olhar treinado consegue perceber coisas que passariam despercebidas por outras pessoas.'}
];

const RACES = [
  {name:'Alienígenas',trait:'Adaptação extraterrestre',ability:'Uma vez por cena, pode utilizar uma parte do próprio corpo para realizar algo incomum, como enxergar no escuro, esticar um membro ou produzir uma pequena descarga elétrica. O mestre determina se a ação é possível.'},
  {name:'Humanos',trait:'Jeitinho brasileiro',ability:'Uma vez por cena, pode improvisar uma solução utilizando algum objeto próximo. Recebe +1 no teste relacionado à improvisação.'},
  {name:'Híbridos',trait:'Instinto animal',ability:'Escolha uma característica especial relacionada ao seu animal. Uma vez por cena, pode utilizá-la para receber +1 em um teste relacionado à sua espécie. O mestre determina quais características são possíveis.'},
];


function notify(message:string, type:'success'|'error'|'info'='success') {
  window.dispatchEvent(new CustomEvent('hypermercado-toast',{detail:{message,type,id:Date.now()+Math.random()}}));
}
function ToastHost() {
  const [items,setItems]=useState<{id:number;message:string;type:string}[]>([]);
  useEffect(()=>{
    const handler=(event:Event)=>{
      const detail=(event as CustomEvent).detail;
      const id=Date.now()+Math.floor(Math.random()*10000);
      setItems(old=>[...old,{id,message:detail.message,type:detail.type||'success'}]);
      window.setTimeout(()=>setItems(old=>old.filter(item=>item.id!==id)),4000);
    };
    window.addEventListener('hypermercado-toast',handler);
    return ()=>window.removeEventListener('hypermercado-toast',handler);
  },[]);
  return <div className="toast-viewport" aria-live="polite">{items.map(item=><div key={item.id} className={`app-toast ${item.type}`}><span className="toast-mark">{item.type==='error'?'!':'✓'}</span>{item.message}</div>)}</div>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<PreviewProfile>({name:'',className:'',race:'',origin:'',sector:'',role:'',hp:10,hpMax:10,sanity:10,sanityMax:10,description:''});
  const [playerUid, setPlayerUid] = useState('');

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    // Sessão somente em memória e logout explícito ao iniciar o site:
    // ao fechar/recarregar a página, será necessário entrar novamente.
    (async () => {
      try {
        await setPersistence(auth, inMemoryPersistence);
        await signOut(auth);
      } catch (error) {
        console.error('Não foi possível limpar a sessão anterior:', error);
      }
      if (cancelled) return;
      unsubscribe = onAuthStateChanged(auth, async user => {
    if (!user) { setScreen('login'); return; }
    try {
      const snapshot = await getDoc(doc(db,'usuarios',user.uid));
      if (!snapshot.exists()) { await signOut(auth); setNotice('Este login não possui uma ficha ativa ou a conta foi removida. Peça ao mestre para verificar seu cadastro.'); return; }
      const data = snapshot.data();
      if (data.role === 'jogador' && data.sheetActive === false) {
        await signOut(auth);
        setNotice('Este login não possui uma ficha ativa. Peça ao mestre para criar ou reativar sua ficha.');
        return;
      }
      if (data.role === 'jogador' && !data.characterName && !data.character?.characterName) {
        await signOut(auth);
        setNotice('Este login ainda não possui uma ficha ativa. Peça ao mestre para criar sua ficha.');
        return;
      }
      setPlayerUid(user.uid);
      if (data.role === 'mestre' && user.uid === MASTER_UID) setScreen('master');
      else if (data.role === 'jogador') {
        setProfile(old=>({...old,name:data.character?.characterName || data.characterName || data.username || 'Colaborador',className:data.character?.className || '',race:data.character?.race || '',origin:data.character?.origin || '',sector:data.character?.sector || '',role:data.character?.role || '',hp:data.character?.vitality?.current ?? 10,hpMax:data.character?.vitality?.max ?? 10,sanity:data.character?.sanity?.current ?? 10,sanityMax:data.character?.sanity?.max ?? 10,description:data.character?.description || '',playerName:data.playerName || data.username || '',photo:data.character?.photo || '',attributes:data.character?.attributes || {FOR:10,AGI:10,INT:10,PRE:10,VIG:10}}));
        setScreen('player');
      } else { await signOut(auth); setNotice('Acesso não autorizado.'); }
    } catch { await signOut(auth); setNotice('Não foi possível verificar suas permissões. Confira a conexão e as regras do Firestore.'); }
      });
    })();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  async function handleLogin(e:React.FormEvent) {
    e.preventDefault(); setNotice('');
    const clean = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(clean)) { setNotice('Use um nome de usuário com 3 a 24 caracteres: letras sem acento, números, ponto, hífen ou underline.'); return; }
    setBusy(true);
    try { await signInWithEmailAndPassword(auth,usernameEmail(clean),password); }
    catch (error:any) {
      const code = error?.code;
      setNotice(code === 'auth/invalid-credential' || code === 'auth/user-not-found' ? 'Usuário ou senha incorretos.' : code === 'auth/operation-not-allowed' ? 'O provedor E-mail/senha não está habilitado no Firebase Authentication.' : code === 'auth/network-request-failed' ? 'Falha de conexão. Verifique sua internet e tente novamente.' : code === 'auth/too-many-requests' ? 'Muitas tentativas. Aguarde um pouco e tente novamente.' : `Não foi possível entrar (${code || 'erro desconhecido'}). Confira os dados e a configuração do Firebase.`);
    }
    finally { setBusy(false); }
  }
  async function logout() { await signOut(auth); setScreen('login'); setPassword(''); setNotice(''); }
  if (screen === 'player') return <><PlayerHome onLogout={logout} profile={profile} uid={playerUid}/><ToastHost/></>;
  if (screen === 'master') return <><MasterHome onLogout={logout}/><ToastHost/></>;
  return <><main className="login-layout">
    <section className="login-brand-panel"><div className="brand-lockup"><div className="brand-mark"><ShoppingBasket size={25}/></div><span>HYPERMERCADO</span></div><div className="brand-message"><span className="eyebrow light">SISTEMA INTERNO · RECURSOS HUMANOS</span><h1>Gente boa.<br/><em>Histórias melhores.</em></h1><p>O cadastro, a trajetória e os registros dos nossos colaboradores em um só lugar.</p></div><div className="brand-footer"><span>DESDE A PRIMEIRA CONTRATAÇÃO</span><span>PORTAL DO COLABORADOR</span></div><div className="decor decor-one"/><div className="decor decor-two"/></section>
    <section className="login-side"><div className="login-theme"><ThemeMenu/></div><div className="login-card"><div className="mobile-brand"><div className="brand-mark"><ShoppingBasket size={22}/></div><b>HYPERMERCADO</b></div><div className="login-heading"><span className="eyebrow">ACESSO RESTRITO</span><h2>Boas-vindas.</h2><p>Entre com seu usuário e senha para acessar seu cadastro.</p></div>
      <form onSubmit={handleLogin}><label htmlFor="username">Nome de usuário</label><input id="username" type="text" autoComplete="username" placeholder="Digite seu usuário" value={username} onChange={e=>setUsername(e.target.value)} required/><label htmlFor="password">Senha</label><div className="password-wrap"><input id="password" type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Digite sua senha" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="icon-button" type="button" aria-label="Mostrar senha" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div><button className="primary-button" type="submit" disabled={busy}>{busy?'Verificando...':'Entrar no sistema'} <ArrowRight size={17}/></button></form>
      {notice && <p className="notice">{notice}</p>}<div className="login-security"><LockKeyhole size={14}/> Ambiente privado para os integrantes da campanha</div></div><div className="side-bottom">HYPERMERCADO <span>•</span> SISTEMA DE GESTÃO DE PERSONAGENS</div></section>
  </main><ToastHost/></>;
}

function ThemeMenu() {
  const [open,setOpen] = useState(false);
  const [theme,setTheme] = useState<'light'|'dark'>(() => {
    const saved = localStorage.getItem('hypermercado-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  function choose(next:'light'|'dark') {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem('hypermercado-theme', next);
    setOpen(false);
  }
  return <div className="theme-menu-wrap">
    <button className="theme-trigger" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label="Alterar tema">{theme==='light'?'☼':'☾'} <span>Tema</span><span className="theme-current">{theme==='light'?'Claro':'Escuro'}</span><span>⌄</span></button>
    {open && <div className="theme-dropdown"><button className={theme==='light'?'selected':''} onClick={()=>choose('light')}>☼ <span>Claro</span>{theme==='light'?'✓':''}</button><button className={theme==='dark'?'selected':''} onClick={()=>choose('dark')}>☾ <span>Escuro</span>{theme==='dark'?'✓':''}</button></div>}
  </div>;
}
function Topbar({role,onLogout}:{role:string;onLogout:()=>void}) { const [fullscreen,setFullscreen]=useState(Boolean(document.fullscreenElement)); useEffect(()=>{const sync=()=>{const active=Boolean(document.fullscreenElement);setFullscreen(active);document.body.classList.toggle('is-fullscreen',active)};sync();document.addEventListener('fullscreenchange',sync);return()=>{document.removeEventListener('fullscreenchange',sync);document.body.classList.remove('is-fullscreen')}},[]); async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{ /* fullscreen pode ser bloqueado pelo navegador */ }} return <header className="topbar"><div className="brand-lockup dark"><div className="brand-mark"><ShoppingBasket size={20}/></div><span>HYPERMERCADO</span></div><div className="top-actions">{role==='PORTAL DO JOGADOR'&&<button type="button" className="fullscreen-toggle" onClick={toggleFullscreen} aria-label={fullscreen?'Sair da tela cheia':'Ativar tela cheia'} title={fullscreen?'Sair da tela cheia':'Tela cheia'}>{fullscreen?<Minimize size={20}/>:<Maximize size={20}/>}</button>}<ThemeMenu/><span className="role-chip">{role}</span><button className="logout" onClick={onLogout}><LogOut size={16}/> Sair</button></div></header>; }

function PlayerHome({onLogout,profile,uid,masterMode=false}:{onLogout:()=>void;profile:PreviewProfile;uid:string;masterMode?:boolean}) {
  const [tab,setTab] = useState<SheetTab>('principal');
  const [description,setDescription] = useState(profile.description || '');
  const [playerHistoryText,setPlayerHistoryText] = useState('');
  const [playerNotes,setPlayerNotes] = useState('');
  const [masterNotes,setMasterNotes] = useState('');
  const [confirmExitOpen,setConfirmExitOpen] = useState(false);
  const [manualSaving,setManualSaving] = useState(false);
  const [descriptionSaving,setDescriptionSaving] = useState(false);
  const [descriptionMessage,setDescriptionMessage] = useState('');
  const [classPage,setClassPage] = useState(0);
  const [attributes,setAttributes] = useState<Record<string,number>>(profile.attributes || {FOR:10,AGI:10,INT:10,PRE:10,VIG:10});
  const [photo,setPhoto] = useState(profile.photo || '');
  const [skillLevels,setSkillLevels] = useState<Record<string,number>>({});
  const [sheetReady,setSheetReady]=useState(false);
  const lastSavedSheet=useRef('');
  const pendingSnapshotSave=useRef('');
  const [extraAbilities,setExtraAbilities] = useState<{id:string;category:'Raça'|'Classe'|'Origem';name:string;description:string}[]>([]);
  const [addAbilityOpen,setAddAbilityOpen] = useState(false);
  const [addCategory,setAddCategory] = useState<'Raça'|'Classe'|'Origem'>('Raça');
  const [addSource,setAddSource] = useState('');
  const [addAbilityName,setAddAbilityName] = useState('');
  const [inventoryItems,setInventoryItems] = useState<{id:number;name:string;attack:string;damage:string;critical:string}[]>([]);
  const [inventoryPage,setInventoryPage] = useState(0);
  const inventoryPageSize = 5;
  const inventoryPageCount = Math.max(1,Math.ceil(inventoryItems.length/inventoryPageSize));
  const visibleInventoryItems = inventoryItems.slice(inventoryPage*inventoryPageSize,(inventoryPage+1)*inventoryPageSize);
  const [itemFormOpen,setItemFormOpen] = useState(false);
  const [editingItemId,setEditingItemId] = useState<number|null>(null);
  const [itemName,setItemName] = useState('');
  const [itemAttack,setItemAttack] = useState('');
  const [itemDamage,setItemDamage] = useState('');
  const [itemCritical,setItemCritical] = useState('');
  const [vitality,setVitality] = useState({current:profile.hp,max:profile.hpMax});
  const [sanity,setSanity] = useState({current:profile.sanity,max:profile.sanityMax});
  const [liveName,setProfileName] = useState(profile.name);
  const [liveDetails,setProfileDetails] = useState({className:profile.className,race:profile.race,origin:profile.origin,sector:profile.sector,role:profile.role,playerName:profile.playerName || ''});
  // Mantém a ficha do jogador sincronizada com usuarios/{uid}.character.
  // O mestre edita os dados dentro do mapa "character" no mesmo documento.
  useEffect(() => {
    const userRef = doc(db,'usuarios',uid);
    return onSnapshot(userRef, snapshot => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const character = data.character || {};
      const loadedPayload={characterName:character.characterName||data.characterName||data.username||'',className:character.className||'',race:character.race||'',origin:character.origin||'',sector:character.sector||'',role:character.role||'',description:character.description||'',playerHistoryText:character.playerHistoryText||'',playerNotes:character.playerNotes||'',masterNotes:character.masterNotes||'',attributes:character.attributes||{FOR:10,AGI:10,INT:10,PRE:10,VIG:10},vitality:character.vitality||{current:10,max:10},sanity:character.sanity||{current:10,max:10},photo:character.photo||'',skillLevels:character.skillLevels||{},extraAbilities:character.extraAbilities||[],inventoryItems:character.inventoryItems||[]};
      const incomingSerialized=JSON.stringify(loadedPayload);
      // O Firestore devolve um snapshot depois de cada gravação. Não devemos
      // reaplicar esse eco aos estados React, pois isso reinicia o autosave.
      if (pendingSnapshotSave.current === incomingSerialized) {
        lastSavedSheet.current=incomingSerialized;
        pendingSnapshotSave.current='';
        setSheetReady(true);
        return;
      }
      if (lastSavedSheet.current === incomingSerialized) return;

      setDescription(character.description || '');
      setPlayerHistoryText(character.playerHistoryText || '');
      setPlayerNotes(character.playerNotes || '');
      setMasterNotes(character.masterNotes || '');
      setAttributes(character.attributes || {FOR:10,AGI:10,INT:10,PRE:10,VIG:10});
      setVitality(character.vitality || {current:10,max:10});
      setSanity(character.sanity || {current:10,max:10});
      setPhoto(character.photo || '');
      setProfileName(character.characterName || data.characterName || (masterMode ? '' : data.username || 'Colaborador'));
      setProfileDetails({
        className:character.className || '', race:character.race || '',
        origin:character.origin || '', sector:character.sector || '',
        role:character.role || '', playerName:data.playerName || data.username || ''
      });
      setSkillLevels(character.skillLevels || {});
      setExtraAbilities(character.extraAbilities || []);
      setInventoryItems(character.inventoryItems || []);
      lastSavedSheet.current=incomingSerialized;
      setSheetReady(true);
    }, error => console.error('Erro ao sincronizar ficha:',error));
  },[uid]);
  const buildSheetPayload = () => ({characterName:liveName,className:liveDetails.className,race:liveDetails.race,origin:liveDetails.origin,sector:liveDetails.sector,role:liveDetails.role,description,playerHistoryText,playerNotes,masterNotes,attributes,vitality,sanity,photo,skillLevels,extraAbilities,inventoryItems});
  const currentSerialized = JSON.stringify(buildSheetPayload());
  const hasUnsavedChanges = sheetReady && currentSerialized !== lastSavedSheet.current;

  async function saveSheetManually() {
    if (!masterMode || !sheetReady || manualSaving) return;
    setManualSaving(true);
    try {
      const payload=buildSheetPayload();
      const serialized=JSON.stringify(payload);
      pendingSnapshotSave.current=serialized;
      await setDoc(doc(db,'usuarios',uid),{sheetActive:Boolean(liveName.trim()),characterName:liveName,character:payload,updatedAt:serverTimestamp()},{merge:true});
      lastSavedSheet.current=serialized;
      pendingSnapshotSave.current='';
      notify('Ficha salva com sucesso.','success');
      return true;
    } catch(error) {
      pendingSnapshotSave.current='';
      console.error('Falha ao salvar ficha do mestre:',error);
      notify('Não foi possível salvar a ficha.','error');
      return false;
    } finally { setManualSaving(false); }
  }
  function requestExit() {
    if (masterMode && hasUnsavedChanges) setConfirmExitOpen(true);
    else onLogout();
  }
  useEffect(()=>{
    if(!sheetReady || masterMode)return;
    const payload=buildSheetPayload();
    const serialized=JSON.stringify(payload);
    if(serialized===lastSavedSheet.current)return;
    const timer=window.setTimeout(async()=>{
      try{
        pendingSnapshotSave.current=serialized;
        await setDoc(doc(db,'usuarios',uid),{sheetActive:Boolean(liveName.trim()),characterName:liveName,character:payload,updatedAt:serverTimestamp()},{merge:true});
        lastSavedSheet.current=serialized;
        pendingSnapshotSave.current='';
        notify('Ficha salva automaticamente.','success');
      }catch(error){pendingSnapshotSave.current='';console.error('Falha no salvamento automático:',error);notify('Não foi possível salvar a alteração.','error');}
    },900);
    return ()=>window.clearTimeout(timer);
  },[uid,sheetReady,masterMode,liveName,liveDetails.className,liveDetails.race,liveDetails.origin,liveDetails.sector,liveDetails.role,description,playerHistoryText,playerNotes,masterNotes,attributes,vitality,sanity,photo,skillLevels,extraAbilities,inventoryItems]);
  const attributeModifier = (value:number) => Math.floor((value-10)/2);
  const tabs: {id:SheetTab;label:string;icon:React.ReactNode}[] = [
    {id:'principal',label:'Principal',icon:<UserRound size={16}/>}, {id:'atributos',label:'Atributos',icon:<Sparkles size={16}/>}, {id:'pericias',label:'Perícias',icon:<ClipboardList size={16}/>}, {id:'habilidades',label:'Habilidades',icon:<Sparkles size={16}/>}, {id:'inventario',label:'Inventário',icon:<Package size={16}/>}, {id:'guias',label:'Guias',icon:<BookUser size={16}/>}, {id:'historico',label:'Histórico',icon:<ScrollText size={16}/>}
  ];
  return <div className="app-shell player-shell"><Topbar role={masterMode?'EDIÇÃO DO MESTRE':'PORTAL DO JOGADOR'} onLogout={requestExit}/><main className="player-workspace">
    {masterMode && <button type="button" className="back-directory" onClick={requestExit}>← Voltar ao painel do mestre</button>}
    <div className="sheet-heading"><div><div className="page-kicker">{masterMode?'PAINEL DO MESTRE':'PORTAL DO COLABORADOR'} <span>/</span> {masterMode?'EDIÇÃO COMPLETA':'MEU CADASTRO'}</div><h1>Ficha do funcionário</h1><p>{masterMode?'Todos os campos desta ficha estão liberados para edição.':'Seu registro de personagem no Hypermercado.'}</p></div><div className="sheet-actions"><span className="status-pill"><i/> {masterMode?'EDIÇÃO DO MESTRE':'CADASTRO INDIVIDUAL'}</span>{masterMode ? <button type="button" className="save-character-button master-save-button" disabled={!hasUnsavedChanges || manualSaving} onClick={saveSheetManually}>{manualSaving?'Salvando...':'Salvar alterações'}</button> : <span className="save-status"><LockKeyhole size={14}/> Salvamento automático</span>}</div></div>
    <section className="sheet-frame">
      <aside className="sheet-identity"><div className="identity-photo">{photo?<img src={photo} alt="Foto do personagem"/>:<><UserRound size={45}/><span>FOTO 3 × 4</span></>}</div>{masterMode && <label className="master-photo-edit">Alterar foto<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result||""));reader.readAsDataURL(file);}}/></label>}<span className="eyebrow">COLABORADOR</span><h2>{liveName || 'Seu personagem'}</h2><p className="identity-muted">Aguardando cadastro inicial</p><div className="identity-rule"/><div className="identity-detail"><span>SETOR</span><b>{liveDetails.sector || 'A definir'}</b></div><div className="identity-detail"><span>CARGO / FUNÇÃO</span><b>{liveDetails.role || 'A definir'}</b></div><div className="identity-detail"><span>JOGADOR</span><b>{liveDetails.playerName || 'Sua conta'}</b></div><div className="identity-status"><i/> Ficha em preparação</div></aside>
      <div className="sheet-main"><nav className="sheet-tabs" aria-label="Seções da ficha">{tabs.map(t=><button key={t.id} className={tab===t.id?'active':''} onClick={()=>setTab(t.id)}>{t.icon}{t.label}</button>)}</nav>
        <div className="sheet-panel" key={tab}>
          {tab==='principal' && <><div className="panel-title"><div><span className="eyebrow">VISÃO GERAL</span><h2>Informações do colaborador</h2></div><span className="panel-code">CADASTRO · 001</span></div>{masterMode ? <div className="overview-grid master-overview-edit"><label className="character-field">Nome do personagem<input value={liveName} onChange={e=>setProfileName(e.target.value)}/></label><label className="character-field character-select-field">Classe<select value={liveDetails.className} onChange={e=>setProfileDetails(old=>({...old,className:e.target.value}))}><option value="">Selecione</option>{CLASSES.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label className="character-field character-select-field">Raça<select value={liveDetails.race} onChange={e=>setProfileDetails(old=>({...old,race:e.target.value}))}><option value="">Selecione</option>{RACES.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label className="character-field character-select-field">Origem<select value={liveDetails.origin} onChange={e=>setProfileDetails(old=>({...old,origin:e.target.value}))}><option value="">Selecione</option>{ORIGINS.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label className="character-field">Setor<input value={liveDetails.sector} onChange={e=>setProfileDetails(old=>({...old,sector:e.target.value}))}/></label><label className="character-field">Cargo / função<input value={liveDetails.role} onChange={e=>setProfileDetails(old=>({...old,role:e.target.value}))}/></label></div> : <div className="overview-grid"><InfoTile label="NOME DO PERSONAGEM" value={liveName || 'Aguardando preenchimento'} icon={<UserRound/>}/><InfoTile label="CLASSE" value={liveDetails.className || 'A definir'} icon={<BriefcaseBusiness/>}/><InfoTile label="RAÇA" value={liveDetails.race || 'A definir'} icon={<Boxes/>}/><InfoTile label="ORIGEM" value={liveDetails.origin || 'A definir'} icon={<BadgeCheck/>}/></div>}<label className="character-field player-description-field">Descrição / aparência<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={5} placeholder="Descreva seu personagem, aparência, roupas e detalhes importantes..."/></label>{descriptionMessage&&<p className="notice">{descriptionMessage}</p>}<div className="summary-row"><ResourceCard title="VIDA" icon={<HeartPulse size={17}/>} value={vitality} onChange={setVitality}/><ResourceCard title="SANIDADE" icon={<Sparkles size={17}/>} value={sanity} onChange={setSanity}/></div><div className="panel-note"><BadgeCheck size={17}/><span>Os dados cadastrados pelo mestre são sincronizados automaticamente nesta ficha.</span></div></>}
          {tab==='atributos' && <><PanelTitle kicker="CAPACIDADES" title="Atributos do personagem" code="01 · ATRIBUTOS"/><div className="attribute-grid five-attributes">{[{name:'Força',abbr:'FOR'},{name:'Agilidade',abbr:'AGI'},{name:'Inteligência',abbr:'INT'},{name:'Presença',abbr:'PRE'},{name:'Vigor',abbr:'VIG'}].map(a=><AttributeCard key={a.abbr} name={a.name} abbr={a.abbr} value={attributes[a.abbr]} onChange={next=>setAttributes(old=>({...old,[a.abbr]:next}))}/>)}</div><div className="panel-note"><Sparkles size={17}/><span>Todos começam em 10. O modificador é calculado automaticamente: a cada 2 pontos acima ou abaixo de 10, altera em +1 ou −1.</span></div></>}
          {tab==='pericias' && <><PanelTitle kicker="COMPETÊNCIAS" title="Perícias" code="02 · PERÍCIAS"/><div className="skill-instruction">Selecione o grau de treinamento de cada perícia. O total combina o modificador do atributo com o bônus escolhido.</div><div className="skills-table-grid">{[[['Diplomacia','PRE'],['Enganação','PRE'],['Fortitude','VIG'],['Furtividade','AGI'],['Iniciativa','AGI'],['Intimidação','PRE'],['Intuição','PRE'],['Investigação','INT'],['Luta','FOR'],['Medicina','INT'],['Ocultismo*','INT']],[['Percepção','INT'],['Pilotagem*','AGI'],['Pontaria','AGI'],['Profissão*','INT'],['Reflexos','AGI'],['Religião*','PRE'],['Sobrevivência','INT'],['Tática*','INT'],['Tecnologia*','INT'],['Vontade','PRE']]].map((col,i)=><div className="skill-table" key={i}><div className="skill-table-head"><b>PERÍCIA</b><b>ATRIBUTO</b><b>TREINAMENTO</b><b>TOTAL</b></div>{col.map(([name,attr])=><SkillRow key={name} name={name} attr={attr} level={skillLevels[name]??0} modifier={attributeModifier(attributes[attr]??10)} onChange={level=>setSkillLevels(old=>({...old,[name]:level}))}/>)}</div>)}</div><div className="panel-note"><ClipboardList size={16}/><span>* Perícias que podem exigir treinamento, conforme as regras da campanha. Bônus: treinado +5, especializado +10 e veterano +15.</span></div></>}
          {tab==='habilidades' && <>
            <PanelTitle kicker="RECURSOS DO PERSONAGEM" title="Habilidades" code="03 · HABILIDADES"/>
            <p className="abilities-intro">As habilidades da raça, classe e origem escolhidas no cadastro aparecem automaticamente aqui. O mestre também pode acrescentar outras habilidades à ficha.</p>
            <div className="abilities-toolbar"><div><span className="eyebrow">REGISTRO DE HABILIDADES</span><b>{3 + extraAbilities.length} habilidade(s) disponíveis</b></div><button type="button" className="add-ability-button" onClick={()=>setAddAbilityOpen(v=>!v)}><span>＋</span> Adicionar habilidade</button></div>
            {addAbilityOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setAddAbilityOpen(false)}}><section className="ability-modal" role="dialog" aria-modal="true" aria-labelledby="ability-modal-title"><div className="ability-modal-head"><div><span className="eyebrow">NOVO REGISTRO</span><h3 id="ability-modal-title">Adicionar habilidade</h3></div><button type="button" className="modal-close" onClick={()=>setAddAbilityOpen(false)} aria-label="Fechar">×</button></div><div className="modal-steps"><span className="current">1. Tipo</span><span className={addSource?'current':''}>2. Origem</span><span className={addAbilityName?'current':''}>3. Habilidade</span></div><label>De onde vem a habilidade?<select value={addCategory} onChange={e=>{setAddCategory(e.target.value as 'Raça'|'Classe'|'Origem');setAddSource('');setAddAbilityName('')}}><option>Raça</option><option>Classe</option><option>Origem</option></select></label><label>Selecione {addCategory.toLowerCase()}<select value={addSource} onChange={e=>{setAddSource(e.target.value);setAddAbilityName('')}}><option value="">Escolha uma opção</option>{(addCategory==='Raça'?RACES:addCategory==='Classe'?CLASSES:ORIGINS).map(x=><option key={x.name} value={x.name}>{x.name}</option>)}</select></label><label>Habilidade disponível<select value={addAbilityName} disabled={!addSource} onChange={e=>setAddAbilityName(e.target.value)}><option value="">{addSource?'Selecione a habilidade':'Escolha primeiro a opção acima'}</option>{(addCategory==='Raça'?RACES.filter(x=>x.name===addSource):addCategory==='Classe'?CLASSES.filter(x=>x.name===addSource):ORIGINS.filter(x=>x.name===addSource)).map(x=><option key={x.trait} value={x.trait}>{x.trait}</option>)}</select></label>{addAbilityName && <div className="ability-modal-preview">{addCategory==='Raça'?RACES.find(x=>x.trait===addAbilityName)?.ability:addCategory==='Classe'?CLASSES.find(x=>x.trait===addAbilityName)?.ability:ORIGINS.find(x=>x.trait===addAbilityName)?.bonus}</div>}<div className="ability-modal-actions"><button type="button" className="modal-cancel" onClick={()=>setAddAbilityOpen(false)}>Cancelar</button><button type="button" disabled={!addAbilityName} onClick={()=>{const item=addCategory==='Raça'?RACES.find(x=>x.trait===addAbilityName):addCategory==='Classe'?CLASSES.find(x=>x.trait===addAbilityName):ORIGINS.find(x=>x.trait===addAbilityName);if(item){setExtraAbilities(old=>old.some(x=>x.category===addCategory&&x.name===item.trait)?old:[...old,{id:`${addCategory}-${item.trait}-${Date.now()}`,category:addCategory,name:item.trait,description:'ability' in item?item.ability:item.bonus}]);}setAddAbilityName('');setAddAbilityOpen(false)}}>Adicionar à ficha</button></div></section></div>}
            <div className="abilities-list">
              {(()=>{const race=RACES.find(x=>x.name.toLowerCase()===liveDetails.race.toLowerCase());const cls=CLASSES.find(x=>x.name.toLowerCase()===liveDetails.className.toLowerCase());const origin=ORIGINS.find(x=>x.name.toLowerCase()===liveDetails.origin.toLowerCase());const automatic=[...(race?[{category:'Raça',name:race.trait,description:race.ability,source:race.name}]:[]),...(cls?[{category:'Classe',name:cls.trait,description:cls.ability,source:cls.name}]:[]),...(origin?[{category:'Origem',name:origin.trait,description:origin.bonus,source:origin.name}]:[])];return <>{automatic.map(item=><article className="ability-card" key={`${item.category}-${item.name}`}><div className="ability-card-top"><span>{item.category.toUpperCase()}</span><small>VINCULADA AO CADASTRO</small></div><h3>{item.name}</h3><p>{item.description}</p><footer>Origem: {item.source}</footer></article>)}{extraAbilities.map(item=><article className="ability-card extra-ability-card" key={item.id}><div className="ability-card-top"><span>{item.category.toUpperCase()}</span><button type="button" aria-label={`Remover ${item.name}`} onClick={()=>setExtraAbilities(old=>old.filter(x=>x.id!==item.id))}>Remover ×</button></div><h3>{item.name}</h3><p>{item.description}</p><footer>Adicionada manualmente</footer></article>)}</>})()}
              {(!RACES.some(x=>x.name.toLowerCase()===liveDetails.race.toLowerCase())||!CLASSES.some(x=>x.name.toLowerCase()===liveDetails.className.toLowerCase())||!ORIGINS.some(x=>x.name.toLowerCase()===liveDetails.origin.toLowerCase())) && <div className="panel-note"><Sparkles size={16}/><span>Se alguma escolha do cadastro ainda não tiver uma habilidade cadastrada, ela poderá ser adicionada pelo botão acima.</span></div>}
            </div>
          </>}
          {tab==='guias' && <><PanelTitle kicker="MANUAL DA CAMPANHA" title="Guias e referências" code="06 · GUIAS"/><div className="guide-layout">
  <section className="guide-section"><span className="eyebrow">ESPÉCIES</span><h3>Raças</h3>
    <div className="race-entry"><details className="guide-dropdown"><summary>Alienígenas</summary><p>Seres vindos de outros planetas, os alienígenas possuem aparências e características bastante variadas. Alguns estão na Terra há gerações, enquanto outros ainda tentam entender os costumes humanos. Apesar de suas diferenças, encontraram seu espaço na sociedade e até mesmo no mercado de trabalho.</p><div className="guide-ability"><b>Habilidade — Adaptação extraterrestre</b><p>Uma vez por cena, pode utilizar uma parte do próprio corpo para realizar algo incomum, como enxergar no escuro, esticar um membro ou produzir uma pequena descarga elétrica. O mestre determina se a ação é possível.</p></div><div className="guide-item"><b>Item inicial:</b> Um tradutor universal portátil.</div></details></div>
    <div className="race-entry"><details className="guide-dropdown"><summary>Humanos</summary><p>Conhecidos por sua criatividade e capacidade de adaptação, os humanos não possuem características extraordinárias, mas conseguem encontrar soluções para quase qualquer situação. Afinal, improvisar também é uma habilidade.</p><div className="guide-ability"><b>Habilidade — Jeitinho brasileiro</b><p>Uma vez por cena, pode improvisar uma solução utilizando algum objeto próximo. Recebe +1 no teste relacionado à improvisação.</p></div><div className="guide-item"><b>Item inicial:</b> Um celular com 15% de bateria.</div></details></div>
    <div className="race-entry"><details className="guide-dropdown"><summary>Híbridos</summary><p>Seres humanoides com características de animais, os híbridos possuem diferentes aparências, sentidos e habilidades naturais. Podem apresentar orelhas, caudas, penas, escamas, garras e outras características de sua espécie.</p><div className="guide-ability"><b>Habilidade — Instinto animal</b><p>Escolha uma característica especial relacionada ao seu animal. Uma vez por cena, pode utilizá-la para receber +1 em um teste relacionado à sua espécie. O mestre determina quais características são possíveis.</p></div><div className="guide-item"><b>Item inicial:</b> Um acessório personalizado relacionado ao seu animal, como coleira, óculos, presilha ou bandana.</div></details></div>
  </section>
  <section className="guide-section classes-guide"><span className="eyebrow">FUNÇÕES</span><h3>Classes</h3><p className="origins-intro">Abra uma classe para conhecer seu perfil e sua habilidade especial.</p>
    <div className="classes-grid">{CLASSES.slice(classPage*5,classPage*5+5).map((item,index)=><details className="class-card" key={item.name}><summary><span className="origin-number">{String(classPage*5+index+1).padStart(2,'0')}</span><span className="origin-name">{item.name}</span><span className="origin-chevron">⌄</span></summary><div className="class-detail"><p>{item.description}</p><div className="guide-ability"><b>Habilidade — {item.trait}</b><p>{item.ability}</p></div></div></details>)}</div>
    <div className="class-pagination"><button type="button" disabled={classPage===0} onClick={()=>setClassPage(p=>Math.max(0,p-1))}>← Anterior</button><span>Página {classPage+1} de 2</span><button type="button" disabled={classPage===1} onClick={()=>setClassPage(p=>Math.min(1,p+1))}>Próxima →</button></div>
  </section>
</div>
<section className="guide-section origins-guide"><span className="eyebrow">HISTÓRICO PROFISSIONAL</span><h3>Origens</h3><p className="origins-intro">Escolha uma origem para representar a experiência que seu personagem traz para o Hipermercado. Abra uma opção para conhecer sua característica.</p><div className="origins-grid">{ORIGINS.map((item,index)=><details className="origin-card" key={item.name}><summary><span className="origin-number">{String(index+1).padStart(2,'0')}</span><span className="origin-name">{item.name}</span><span className="origin-chevron">⌄</span></summary><div className="origin-detail"><b>{item.trait}</b><p>{item.description}</p><div><strong>Benefício:</strong> {item.bonus}</div></div></details>)}</div></section><div className="panel-note"><BookUser size={16}/><span>Os guias são referências da campanha. O conteúdo pode ser ampliado e revisado pelo mestre.</span></div></>}
          {tab==='inventario' && <><PanelTitle kicker="PERTENCES" title="Inventário e equipamentos" code="04 · ITENS"/><div className="inventory-toolbar"><p>Registre os itens que seu personagem carrega.</p><button type="button" className="add-ability-button" onClick={()=>{setEditingItemId(null);setItemName('');setItemAttack('');setItemDamage('');setItemCritical('');setItemFormOpen(v=>!v)}}>＋ Adicionar item</button></div>{itemFormOpen && <form className="inventory-form" onSubmit={e=>{e.preventDefault();if(!itemName.trim())return;const values={name:itemName.trim(),attack:itemAttack.trim(),damage:itemDamage.trim(),critical:itemCritical.trim()};if(editingItemId!==null){setInventoryItems(old=>old.map(x=>x.id===editingItemId?{...x,...values}:x));}else{setInventoryItems(old=>[...old,{id:Date.now(),...values}]);setInventoryPage(Math.max(0,Math.ceil((inventoryItems.length+1)/inventoryPageSize)-1));}setItemName('');setItemAttack('');setItemDamage('');setItemCritical('');setEditingItemId(null);setItemFormOpen(false)}}><label>{editingItemId!==null?'Editar nome do item':'Nome do item'}<input autoFocus value={itemName} onChange={e=>setItemName(e.target.value)} placeholder="Ex.: Bastão de segurança" required/></label><div className="inventory-optional-fields"><label>Teste de ataque<input value={itemAttack} onChange={e=>setItemAttack(e.target.value)} placeholder="—"/></label><label>Dano<input value={itemDamage} onChange={e=>setItemDamage(e.target.value)} placeholder="—"/></label><label>Crítico<input value={itemCritical} onChange={e=>setItemCritical(e.target.value)} placeholder="—"/></label></div><div className="inventory-form-actions"><button type="button" className="modal-cancel" onClick={()=>{setItemFormOpen(false);setEditingItemId(null)}}>Cancelar</button><button type="submit" disabled={!itemName.trim()}>{editingItemId!==null?'Salvar alterações':'Salvar item'}</button></div></form>}{inventoryItems.length===0?<div className="skills-placeholder inventory-empty"><Package size={28}/><b>Nenhum item registrado</b><span>Equipamentos, consumíveis, dinheiro e demais pertences do personagem ficarão nesta seção.</span></div>:<div className="inventory-list">{visibleInventoryItems.map((item,index)=><article className={`inventory-item inventory-item-tone-${index%3}`} key={item.id}><div className="inventory-item-title"><Package size={18}/><h3>{item.name}</h3><button type="button" className="inventory-edit" onClick={()=>{setEditingItemId(item.id);setItemName(item.name);setItemAttack(item.attack);setItemDamage(item.damage);setItemCritical(item.critical);setItemFormOpen(true)}}>Editar</button><button type="button" onClick={()=>{const next=inventoryItems.filter(x=>x.id!==item.id);setInventoryItems(next);setInventoryPage(p=>Math.min(p,Math.max(0,Math.ceil(next.length/inventoryPageSize)-1)))}}>Remover</button></div><div className="inventory-item-stats"><div><span>TESTE DE ATAQUE</span><b>{item.attack||'—'}</b></div><div><span>DANO</span><b>{item.damage||'—'}</b></div><div><span>CRÍTICO</span><b>{item.critical||'—'}</b></div></div></article>)}</div>}{inventoryItems.length>inventoryPageSize&&<div className="class-pagination inventory-pagination"><button type="button" disabled={inventoryPage===0} onClick={()=>setInventoryPage(p=>Math.max(0,p-1))}>← Anterior</button><span>Página {inventoryPage+1} de {inventoryPageCount} · {inventoryItems.length} itens</span><button type="button" disabled={inventoryPage>=inventoryPageCount-1} onClick={()=>setInventoryPage(p=>Math.min(inventoryPageCount-1,p+1))}>Próxima →</button></div>}</>}
          {tab==='historico' && <><PanelTitle kicker="REGISTROS" title="Histórico do colaborador" code="05 · HISTÓRICO"/><div className="history-grid"><label className="history-card history-editable"><span>OBSERVAÇÕES DO JOGADOR</span><textarea value={playerNotes} onChange={e=>setPlayerNotes(e.target.value)} rows={5} placeholder="Anotações pessoais, lembretes e informações que deseja guardar..."/></label>{masterMode ? <label className="history-card history-editable"><span>OBSERVAÇÕES DO MESTRE</span><textarea value={masterNotes} onChange={e=>setMasterNotes(e.target.value)} rows={5} placeholder="Anotações privadas do mestre sobre o personagem..."/></label> : <div className="history-card"><span>OBSERVAÇÕES DO MESTRE</span><p>{masterNotes || 'Nenhuma observação registrada pelo mestre.'}</p></div>}</div><label className="history-card history-lore history-editable"><span>HISTÓRIA / LORE DO PERSONAGEM</span><textarea value={playerHistoryText} onChange={e=>setPlayerHistoryText(e.target.value)} rows={9} placeholder="Conte a história do seu personagem, seus objetivos, acontecimentos importantes e detalhes do passado..."/></label></>}
        </div>
      </div>
    </section>
    {masterMode && confirmExitOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setConfirmExitOpen(false)}}><section className="ability-modal exit-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="exit-confirm-title"><div className="ability-modal-head"><div><span className="eyebrow">ALTERAÇÕES PENDENTES</span><h3 id="exit-confirm-title">Sair da ficha?</h3></div><button type="button" className="modal-close" onClick={()=>setConfirmExitOpen(false)} aria-label="Fechar">×</button></div><p>Você fez alterações que ainda não foram salvas. Deseja salvá-las antes de voltar ao painel do mestre?</p><div className="ability-modal-actions"><button type="button" className="modal-cancel" onClick={()=>{setConfirmExitOpen(false);onLogout()}}>Sair sem salvar</button><button type="button" disabled={manualSaving} onClick={async()=>{const saved=await saveSheetManually();if(saved){setConfirmExitOpen(false);onLogout()}}}>{manualSaving?'Salvando...':'Salvar e sair'}</button></div></section></div>}
    <div className="sheet-footer"><span><LockKeyhole size={13}/> Acesso individual protegido</span><span>VISUALIZAÇÃO DE DEMONSTRAÇÃO · DADOS AINDA NÃO SALVOS</span></div>
  </main></div>;
}
function AttributeCard({name,abbr,value,onChange}:{name:string;abbr:string;value:number;onChange:(value:number)=>void}) {
  const modifier = Math.floor((value-10)/2);
  const update = (next:number) => onChange(Number.isFinite(next)?Math.floor(next):0);
  return <div className="attribute-card">
    <span>{abbr}</span><b>{name}</b>
    <div className="attribute-control">
      <button type="button" aria-label={'Diminuir '+name} onClick={()=>update(value-1)}>−</button>
      <input aria-label={name} type="number" step="1" value={value} onChange={e=>update(Number(e.target.value))}/>
      <button type="button" aria-label={'Aumentar '+name} onClick={()=>update(value+1)}>+</button>
    </div>
    <small>Modificador: <strong className="modifier-value">{modifier>0?`+${modifier}`:modifier}</strong></small>
  </div>;
}
function ResourceCard({title,icon,value,onChange}:{title:string;icon:React.ReactNode;value:{current:number;max:number};onChange:React.Dispatch<React.SetStateAction<{current:number;max:number}>>}) {
  const set = (key:'current'|'max',next:number) => onChange(old=>({...old,[key]:Math.max(0,Number.isFinite(next)?Math.floor(next):0)}));
  return <div className="summary-card resource-card">
    <div className="summary-card-head">{icon} {title}</div>
    <div className="resource-controls">
      <div className="resource-number resource-max"><span>Máximo</span><input aria-label={`${title} máximo`} type="number" min="0" value={value.max} onChange={e=>set('max',Number(e.target.value))}/></div>
      <div className="resource-current"><span>Atual</span><div className="resource-current-control">
        <button type="button" aria-label={`Diminuir ${title}`} onClick={()=>set('current',value.current-1)}>−</button>
        <input aria-label={`${title} atual`} type="number" min="0" step="1" value={value.current} onChange={e=>set('current',Number(e.target.value))}/>
        <button type="button" aria-label={`Aumentar ${title}`} onClick={()=>set('current',value.current+1)}>+</button>
      </div></div>
    </div>
  </div>;
}
function SkillRow({name,attr,level,modifier,onChange}:{name:string;attr:string;level:number;modifier:number;onChange:(level:number)=>void}) {
  const [open,setOpen] = useState(false);
  const label = level===0?'—':`+${level}`;
  return <div className="skill-row">
    <span>{name}</span><small>{attr}</small>
    <div className="skill-picker-wrap">
      <button type="button" className={`skill-picker ${level>0?'has-level':''}`} aria-label={`Treinamento de ${name}`} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{label}<span>⌄</span></button>
      {open && <div className="skill-picker-menu">
        {[{value:0,label:'—',name:'Não treinado'},{value:5,label:'+5',name:'Treinado'},{value:10,label:'+10',name:'Especializado'},{value:15,label:'+15',name:'Veterano'}].map(option=><button type="button" key={option.value} className={level===option.value?'selected':''} onClick={()=>{onChange(option.value);setOpen(false)}}><span>{option.name}</span><b>{option.label}</b></button>)}
      </div>}
    </div>
    <strong className="skill-total">{modifier+level>0?`+${modifier+level}`:modifier+level}</strong>
  </div>;
}
function PanelTitle({kicker,title,code}:{kicker:string;title:string;code:string}) { return <div className="panel-title"><div><span className="eyebrow">{kicker}</span><h2>{title}</h2></div><span className="panel-code">{code}</span></div>; }
function InfoTile({label,value,icon}:{label:string;value:string;icon:React.ReactNode}) { return <div className="info-tile"><div className="info-icon">{icon}</div><div><span>{label}</span><b>{value}</b></div></div>; }

function MasterHome({onLogout}:{onLogout:()=>void}) {
  const [query,setQuery]=useState(''); const [accounts,setAccounts]=useState<AccountRow[]>([]);
  const [formOpen,setFormOpen]=useState(false); const [newPlayerName,setNewPlayerName]=useState(''); const [newUsername,setNewUsername]=useState(''); const [newPassword,setNewPassword]=useState(''); const [saving,setSaving]=useState(false); const [feedback,setFeedback]=useState(''); const [selectedPlayer,setSelectedPlayer]=useState<AccountRow|null>(null); const [deleteMenuFor,setDeleteMenuFor]=useState<string|null>(null);
  useEffect(()=>onSnapshot(collection(db,'usuarios'),snap=>setAccounts(snap.docs.map(d=>({id:d.id,...d.data()} as AccountRow)))),[]);
  const players=accounts.filter(a=>a.role==='jogador');
  const filtered=players.filter(a=>(a.username+' '+(a.playerName||'')+' '+(a.characterName||'')).toLowerCase().includes(query.toLowerCase()));
  async function createPlayer(e:React.FormEvent) {
    e.preventDefault(); setFeedback(''); const clean=newUsername.trim().toLowerCase(); const cleanPlayerName=newPlayerName.trim();
    if(!cleanPlayerName){notify('Informe o nome do jogador.','error');return;}
    if(!/^[a-z0-9._-]{3,24}$/.test(clean)){notify('Use 3 a 24 caracteres: letras sem acento, números, ponto, hífen ou underline.','error');return;}
    if(newPassword.length<6){notify('A senha precisa ter pelo menos 6 caracteres.','error');return;}
    setSaving(true);
    let secondary:any;
    try {
      const existing=await getDoc(doc(db,'usernames',clean)); if(existing.exists()){notify('Esse nome de usuário já está em uso.','error');setSaving(false);return;}
      const appName='HypermercadoAccountCreator';
      const secondaryApp=getApps().find(a=>a.name===appName) ?? initializeApp(firebaseConfig,appName);
      secondary=getAuth(secondaryApp);
      const credential=await createUserWithEmailAndPassword(secondary,usernameEmail(clean),newPassword);
      await runTransaction(db,async tx=>{
        const usernameRef=doc(db,'usernames',clean); const userRef=doc(db,'usuarios',credential.user.uid);
        const taken=await tx.get(usernameRef); if(taken.exists()) throw new Error('USERNAME_TAKEN');
        tx.set(usernameRef,{uid:credential.user.uid,username:clean,createdAt:serverTimestamp()});
        tx.set(userRef,{username:clean,playerName:cleanPlayerName,role:'jogador',sheetActive:false,characterName:'',character:{characterName:'',className:'',race:'',origin:'',sector:'',role:'',description:'',notes:'',skillsText:'',abilitiesText:'',inventoryText:'',historyText:'',guidesText:'',attributes:{FOR:10,AGI:10,INT:10,PRE:10,VIG:10},vitality:{current:10,max:10},sanity:{current:10,max:10},photo:''},createdAt:serverTimestamp()});
      });
      await signOut(secondary);
      const createdAccount:AccountRow={id:credential.user.uid,username:clean,playerName:cleanPlayerName,role:'jogador',sheetActive:false,characterName:'',character:{characterName:'',className:'',race:'',origin:'',sector:'',role:'',description:'',notes:'',skillsText:'',abilitiesText:'',inventoryText:'',historyText:'',guidesText:'',attributes:{FOR:10,AGI:10,INT:10,PRE:10,VIG:10},vitality:{current:10,max:10},sanity:{current:10,max:10},photo:''}};
      setNewPlayerName('');setNewUsername('');setNewPassword('');setFormOpen(false);notify('Conta criada com sucesso.');setSelectedPlayer(createdAccount);
    } catch(error:any) {
      if(secondary?.currentUser) { try{await secondary.currentUser.delete();}catch{} }
      notify(error?.message==='USERNAME_TAKEN'?'Esse nome de usuário já está em uso.':error?.code==='auth/email-already-in-use'?'Esse usuário já existe no Firebase Authentication. Escolha outro nome.':'Não foi possível criar a conta. Confira as regras do Firestore e tente novamente.','error');
    } finally {setSaving(false);}
  }
  async function deleteSheet(account:AccountRow) {
    const label=account.characterName || account.playerName || account.username;
    if(!window.confirm(`Excluir somente a ficha de ${label}? A conta e o login serão mantidos.`)) return;
    try {
      await setDoc(doc(db,'usuarios',account.id),{
        sheetActive:false,
        characterName:'',
        character:{characterName:'',className:'',race:'',origin:'',sector:'',role:'',description:'',notes:'',skillsText:'',abilitiesText:'',inventoryText:'',historyText:'',guidesText:'',attributes:{FOR:10,AGI:10,INT:10,PRE:10,VIG:10},vitality:{current:10,max:10},sanity:{current:10,max:10},photo:'',skillLevels:{},extraAbilities:[],inventoryItems:[]},
        updatedAt:serverTimestamp()
      },{merge:true});
      setDeleteMenuFor(null);
      notify('Ficha excluída. O login foi mantido, mas não poderá entrar até receber uma nova ficha.');
    } catch { notify('Não foi possível excluir a ficha. Confira as regras do Firestore.','error'); }
  }
  async function deleteAccount(account:AccountRow) {
    const label=account.playerName || account.username;
    if(!window.confirm(`Excluir definitivamente a conta de ${label}? O perfil, o nome de usuário e o login do Firebase Authentication serão removidos. Essa ação não pode ser desfeita.`)) return;
    try {
      const functions=getFunctions(auth.app);
      const deletePlayerAccount=httpsCallable(functions,'deletePlayerAccount');
      await deletePlayerAccount({uid:account.id});
      setDeleteMenuFor(null);
      notify('Conta e login excluídos definitivamente do Hypermercado.');
    } catch(error:any) {
      console.error('Erro ao excluir conta:',error);
      const code=error?.code || '';
      notify(code==='functions/unauthenticated'?'Sua sessão expirou. Entre novamente como mestre.':code==='functions/permission-denied'?'Somente o mestre pode excluir contas.':code==='functions/not-found'?'A função de exclusão ainda não foi publicada no Firebase.':'Não foi possível excluir a conta do Authentication. Verifique se a Cloud Function foi implantada.','error');
    }
  }
  if(selectedPlayer) return <PlayerHome uid={selectedPlayer.id} masterMode profile={{name:selectedPlayer.character?.characterName||selectedPlayer.characterName||'',className:selectedPlayer.character?.className||'',race:selectedPlayer.character?.race||'',origin:selectedPlayer.character?.origin||'',sector:selectedPlayer.character?.sector||'',role:selectedPlayer.character?.role||'',playerName:selectedPlayer.playerName||selectedPlayer.username,hp:selectedPlayer.character?.vitality?.current??10,hpMax:selectedPlayer.character?.vitality?.max??10,sanity:selectedPlayer.character?.sanity?.current??10,sanityMax:selectedPlayer.character?.sanity?.max??10,description:selectedPlayer.character?.description||'',photo:selectedPlayer.character?.photo||'',attributes:selectedPlayer.character?.attributes||{FOR:10,AGI:10,INT:10,PRE:10,VIG:10}}} onLogout={()=>setSelectedPlayer(null)} />;
  return <div className="app-shell"><Topbar role="ADMINISTRAÇÃO · MESTRE" onLogout={onLogout}/><main className="content"><div className="page-kicker">GESTÃO DE PESSOAS <span>/</span> VISÃO GERAL</div><div className="welcome-row"><div><span className="eyebrow">PAINEL ADMINISTRATIVO</span><h1>Central de colaboradores</h1><p className="subhead">Acompanhe os jogadores e consulte os registros da campanha.</p></div><span className="admin-seal"><ShieldCheck size={17}/> ACESSO DO MESTRE</span></div><div className="stats-grid"><Stat icon={<Users/>} label="JOGADORES CADASTRADOS" value={String(players.length)}/><Stat icon={<FileText/>} label="FICHAS REGISTRADAS" value={String(players.filter(p=>p.characterName).length)}/><Stat icon={<BadgeCheck/>} label="CAMPANHA" value="ATIVA"/></div><section className="directory"><div className="directory-head"><div><span className="eyebrow">QUADRO DE PESSOAL</span><h2>Jogadores e fichas</h2></div><span className="count-label">LISTAGEM DE ACESSOS</span></div><div className="directory-tools"><div className="search-box"><Search size={17}/><input placeholder="Buscar jogador ou personagem" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="outline-button" onClick={()=>{setFeedback('');setFormOpen(v=>!v)}}><Users size={16}/> Novo jogador</button></div>
  {formOpen&&<form className="inventory-form account-create-form" autoComplete="off" onSubmit={createPlayer}><label>Nome do jogador<input autoComplete="off" name="new-player-display-name" value={newPlayerName} onChange={e=>setNewPlayerName(e.target.value)} placeholder="Nome real ou apelido do jogador" required/></label><label>Nome de usuário<input autoComplete="off" name="new-account-username" value={newUsername} onChange={e=>setNewUsername(e.target.value)} placeholder="Ex.: jogador01" required/></label><label>Senha inicial<input type="password" autoComplete="new-password" name="new-account-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={6} placeholder="Mínimo de 6 caracteres" required/></label><div className="inventory-form-actions"><button type="button" className="modal-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button type="submit" disabled={saving}>{saving?'Criando...':'Criar conta'}</button></div></form>}
  <div className="table-wrap"><table><thead><tr><th>JOGADOR</th><th>PERSONAGEM</th><th>STATUS</th><th>FICHA</th></tr></thead><tbody>{filtered.length===0?<tr><td colSpan={4}><div className="table-empty"><div><ClipboardList size={25}/></div><b>{players.length?'Nenhum resultado encontrado':'Nenhum jogador cadastrado ainda'}</b><span>{players.length?'Tente outro termo de busca.':'Crie a primeira conta usando “Novo jogador”.'}</span></div></td></tr>:filtered.map(a=><tr key={a.id}><td className="account-cell"><span>{a.playerName||a.username}</span>{a.playerName&&<small className="account-username">@{a.username}</small>}</td><td>{a.characterName||'Ficha ainda não criada'}</td><td className="status-cell"><span className="status-pill">Ativo</span></td><td className="sheet-actions-cell"><div className="sheet-actions-wrap"><button type="button" className="open-sheet-button" onClick={()=>setSelectedPlayer(a)}><FileText size={14}/> Abrir ficha</button><div className="delete-menu-anchor"><button type="button" className={`delete-sheet-button ${(a.sheetActive===false || !(a.characterName||a.character?.characterName))?'delete-unavailable':''}`} title="Opções de exclusão" aria-label={`Opções de exclusão de ${a.playerName||a.username}`} aria-expanded={deleteMenuFor===a.id} onClick={()=>setDeleteMenuFor(old=>old===a.id?null:a.id)}><Trash2 size={14}/><span>Excluir</span></button>{deleteMenuFor===a.id&&<div className="delete-popover" role="menu"><b>O que deseja excluir?</b><button type="button" role="menuitem" disabled={a.sheetActive===false || !(a.characterName||a.character?.characterName)} onClick={()=>deleteSheet(a)}><FileText size={14}/> Excluir ficha</button><button type="button" role="menuitem" className="delete-account-option" onClick={()=>deleteAccount(a)}><Users size={14}/> Excluir conta do usuário</button></div>}</div></div></td></tr>)}</tbody></table></div><div className="directory-foot"><span><Boxes size={15}/> DADOS DA CAMPANHA</span><span>CADASTROS VISÍVEIS AO MESTRE</span></div></section></main></div>;
}

function Stat({icon,label,value}:{icon:React.ReactNode;label:string;value:string}) { return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>; }

function CharacterEditor({account,onBack}:{account:AccountRow;onBack:()=>void}) {
  // A edição do mestre reutiliza exatamente a ficha completa do jogador,
  // habilitando edição em todas as seções e salvamento manual com confirmação.
  return <PlayerHome uid={account.id} masterMode profile={{
    name:account.character?.characterName||account.characterName||'',
    className:account.character?.className||'',
    race:account.character?.race||'',
    origin:account.character?.origin||'',
    sector:account.character?.sector||'',
    role:account.character?.role||'',
    playerName:account.playerName||account.username,
    hp:account.character?.vitality?.current??10,
    hpMax:account.character?.vitality?.max??10,
    sanity:account.character?.sanity?.current??10,
    sanityMax:account.character?.sanity?.max??10,
    description:account.character?.description||'',
    photo:account.character?.photo||'',
    attributes:account.character?.attributes||{FOR:10,AGI:10,INT:10,PRE:10,VIG:10}
  }} onLogout={onBack}/>;
}
