import { useState } from 'react';
import { ArrowRight, BadgeCheck, BookUser, Boxes, BriefcaseBusiness, ClipboardList, Eye, EyeOff, FileText, HeartPulse, LockKeyhole, LogOut, Package, Search, ShieldCheck, ShoppingBasket, Sparkles, UserRound, Users, Swords, ScrollText } from 'lucide-react';

type Screen = 'login' | 'player' | 'master';
type SheetTab = 'principal' | 'atributos' | 'pericias' | 'habilidades' | 'inventario' | 'guias' | 'historico';

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  function previewLogin(role: 'player' | 'master') { setNotice(''); setScreen(role); }
  function logout() { setScreen('login'); setPassword(''); setNotice(''); }
  if (screen === 'player') return <PlayerHome onLogout={logout} />;
  if (screen === 'master') return <MasterHome onLogout={logout} />;
  return <main className="login-layout">
    <section className="login-brand-panel">
      <div className="brand-lockup"><div className="brand-mark"><ShoppingBasket size={25}/></div><span>MERCADINHO<br/><b>SÓ DEUS SABE</b></span></div>
      <div className="brand-message"><span className="eyebrow light">SISTEMA INTERNO · RECURSOS HUMANOS</span><h1>Gente boa.<br/><em>Histórias melhores.</em></h1><p>O cadastro, a trajetória e os registros dos nossos colaboradores em um só lugar.</p></div>
      <div className="brand-footer"><span>DESDE A PRIMEIRA CONTRATAÇÃO</span><span>PORTAL DO COLABORADOR</span></div><div className="decor decor-one"/><div className="decor decor-two"/>
    </section>
    <section className="login-side"><div className="login-theme"><ThemeMenu/></div><div className="login-card">
      <div className="mobile-brand"><div className="brand-mark"><ShoppingBasket size={22}/></div><b>MERCADINHO SÓ DEUS SABE</b></div>
      <div className="login-heading"><span className="eyebrow">ACESSO RESTRITO</span><h2>Boas-vindas.</h2><p>Entre com suas credenciais para acessar seu cadastro.</p></div>
      <form onSubmit={e => { e.preventDefault(); setNotice('A autenticação será conectada ao Firebase na próxima etapa. Por enquanto, use uma das prévias abaixo para conhecer as duas áreas.'); }}>
        <label htmlFor="email">E-mail</label><input id="email" type="email" placeholder="seu.email@exemplo.com" value={email} onChange={e=>setEmail(e.target.value)} />
        <label htmlFor="password">Senha</label><div className="password-wrap"><input id="password" type={showPassword?'text':'password'} placeholder="Digite sua senha" value={password} onChange={e=>setPassword(e.target.value)}/><button className="icon-button" type="button" aria-label="Mostrar senha" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
        <button className="primary-button" type="submit">Entrar no sistema <ArrowRight size={17}/></button>
      </form>
      {notice && <p className="notice">{notice}</p>}
      <div className="preview-block"><div className="preview-title"><span>PRÉVIA DE INTERFACE</span><i/></div><p>As áreas abaixo são demonstrações visuais, ainda sem autenticação real.</p><div className="preview-actions"><button onClick={()=>previewLogin('player')}><BookUser size={16}/> Ver área do jogador</button><button onClick={()=>previewLogin('master')}><ShieldCheck size={16}/> Ver painel do mestre</button></div></div>
      <div className="login-security"><LockKeyhole size={14}/> Ambiente privado para os integrantes da campanha</div>
    </div><div className="side-bottom">MERCADINHO SÓ DEUS SABE <span>•</span> SISTEMA DE GESTÃO DE PERSONAGENS</div></section>
  </main>;
}

function ThemeMenu() {
  const [open,setOpen] = useState(false);
  const [theme,setTheme] = useState<'light'|'dark'>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  function choose(next:'light'|'dark') {
    setTheme(next); document.documentElement.dataset.theme = next; setOpen(false);
  }
  return <div className="theme-menu-wrap">
    <button className="theme-trigger" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label="Alterar tema">{theme==='light'?'☼':'☾'} <span>Tema</span><span className="theme-current">{theme==='light'?'Claro':'Escuro'}</span><span>⌄</span></button>
    {open && <div className="theme-dropdown"><button className={theme==='light'?'selected':''} onClick={()=>choose('light')}>☼ <span>Claro</span>{theme==='light'?'✓':''}</button><button className={theme==='dark'?'selected':''} onClick={()=>choose('dark')}>☾ <span>Escuro</span>{theme==='dark'?'✓':''}</button></div>}
  </div>;
}
function Topbar({role,onLogout}:{role:string;onLogout:()=>void}) { return <header className="topbar"><div className="brand-lockup dark"><div className="brand-mark"><ShoppingBasket size={20}/></div><span>MERCADINHO<br/><b>SÓ DEUS SABE</b></span></div><div className="top-actions"><ThemeMenu/><span className="role-chip">{role}</span><button className="logout" onClick={onLogout}><LogOut size={16}/> Sair</button></div></header>; }

function PlayerHome({onLogout}:{onLogout:()=>void}) {
  const [tab,setTab] = useState<SheetTab>('principal');
  const tabs: {id:SheetTab;label:string;icon:React.ReactNode}[] = [
    {id:'principal',label:'Principal',icon:<UserRound size={16}/>}, {id:'atributos',label:'Atributos',icon:<Sparkles size={16}/>}, {id:'pericias',label:'Perícias',icon:<ClipboardList size={16}/>}, {id:'habilidades',label:'Habilidades',icon:<Sparkles size={16}/>}, {id:'inventario',label:'Inventário',icon:<Package size={16}/>}, {id:'guias',label:'Guias',icon:<BookUser size={16}/>}, {id:'historico',label:'Histórico',icon:<ScrollText size={16}/>}
  ];
  return <div className="app-shell player-shell"><Topbar role="PORTAL DO JOGADOR" onLogout={onLogout}/><main className="player-workspace">
    <div className="sheet-heading"><div><div className="page-kicker">PORTAL DO COLABORADOR <span>/</span> MEU CADASTRO</div><h1>Ficha do funcionário</h1><p>Seu registro de personagem no Mercadinho Só Deus Sabe.</p></div><div className="sheet-actions"><span className="status-pill"><i/> CADASTRO INDIVIDUAL</span><button className="save-button" disabled><LockKeyhole size={14}/> Salvar ficha</button></div></div>
    <section className="sheet-frame">
      <aside className="sheet-identity"><div className="identity-photo"><UserRound size={45}/><span>FOTO 3 × 4</span></div><span className="eyebrow">COLABORADOR</span><h2>Seu personagem</h2><p className="identity-muted">Aguardando cadastro inicial</p><div className="identity-rule"/><div className="identity-detail"><span>MATRÍCULA</span><b>---</b></div><div className="identity-detail"><span>SETOR</span><b>A definir</b></div><div className="identity-detail"><span>JOGADOR</span><b>Sua conta</b></div><div className="identity-status"><i/> Ficha em preparação</div></aside>
      <div className="sheet-main"><nav className="sheet-tabs" aria-label="Seções da ficha">{tabs.map(t=><button key={t.id} className={tab===t.id?'active':''} onClick={()=>setTab(t.id)}>{t.icon}{t.label}</button>)}</nav>
        <div className="sheet-panel" key={tab}>
          {tab==='principal' && <><div className="panel-title"><div><span className="eyebrow">VISÃO GERAL</span><h2>Informações do colaborador</h2></div><span className="panel-code">CADASTRO · 001</span></div><div className="overview-grid"><InfoTile label="NOME DO PERSONAGEM" value="Aguardando preenchimento" icon={<UserRound/>}/><InfoTile label="CARGO / FUNÇÃO" value="A definir" icon={<BriefcaseBusiness/>}/><InfoTile label="ORIGEM / ESPÉCIE" value="A definir" icon={<Boxes/>}/><InfoTile label="NÍVEL" value="—" icon={<BadgeCheck/>}/></div><div className="summary-row"><div className="summary-card"><div className="summary-card-head"><HeartPulse size={17}/> CONDIÇÃO</div><strong>— / —</strong><span>Pontos de vida</span></div><div className="summary-card"><div className="summary-card-head"><Sparkles size={17}/> RECURSOS</div><strong>— / —</strong><span>Pontos de mana</span></div><div className="summary-card"><div className="summary-card-head"><Swords size={17}/> COMBATE</div><strong>—</strong><span>Defesa</span></div></div><div className="panel-note"><BadgeCheck size={17}/><span>As informações da ficha serão preenchidas quando definirmos o modelo de personagem da campanha.</span></div></>}
          {tab==='atributos' && <><PanelTitle kicker="CAPACIDADES" title="Atributos do personagem" code="01 · ATRIBUTOS"/><div className="attribute-grid five-attributes">{[{name:'Força',abbr:'FOR'},{name:'Agilidade',abbr:'AGI'},{name:'Inteligência',abbr:'INT'},{name:'Presença',abbr:'PRE'},{name:'Vigor',abbr:'VIG'}].map((a,i)=><AttributeCard key={a.abbr} name={a.name} abbr={a.abbr}/>)}</div><div className="panel-note"><Sparkles size={17}/><span>Distribua os valores dos cinco atributos conforme as regras da campanha.</span></div></>}
          {tab==='pericias' && <><PanelTitle kicker="COMPETÊNCIAS" title="Perícias" code="02 · PERÍCIAS"/><div className="skill-instruction">Marque até 3 perícias como treinadas. O atributo associado aparece ao lado; o total será calculado quando definirmos as regras finais.</div><div className="skills-table-grid">{[[['Diplomacia','PRE'],['Enganação','PRE'],['Fortitude','VIG'],['Furtividade','AGI'],['Iniciativa','AGI'],['Intimidação','PRE'],['Intuição','PRE'],['Investigação','INT'],['Luta','FOR'],['Medicina','INT'],['Ocultismo*','INT']],[['Percepção','INT'],['Pilotagem*','AGI'],['Pontaria','AGI'],['Profissão*','INT'],['Reflexos','AGI'],['Religião*','PRE'],['Sobrevivência','INT'],['Tática*','INT'],['Tecnologia*','INT'],['Vontade','PRE']]].map((col,i)=><div className="skill-table" key={i}><div className="skill-table-head"><b>PERÍCIA</b><b>ATRIBUTO</b><b>TREINADO</b><b>TOTAL</b></div>{col.map(([name,attr])=><div className="skill-row" key={name}><span>{name}</span><small>{attr}</small><input type="checkbox" aria-label={'Treinada: '+name}/><input className="skill-total" type="number" aria-label={'Total: '+name} placeholder="—"/></div>)}</div>)}</div><div className="panel-note"><ClipboardList size={16}/><span>* Perícias que podem exigir treinamento, conforme as regras da campanha.</span></div></>}
          {tab==='habilidades' && <><PanelTitle kicker="RECURSOS DO PERSONAGEM" title="Habilidades" code="03 · HABILIDADES"/><div className="guide-card-grid"><div className="guide-card"><span>HABILIDADES DE RAÇA</span><h3>Características de origem</h3><p>Registre aqui os poderes e características concedidos pela raça ou espécie.</p></div><div className="guide-card"><span>HABILIDADES DE CLASSE</span><h3>Treinamento profissional</h3><p>Habilidades recebidas pela classe, nível e escolhas de evolução.</p></div><div className="guide-card"><span>PODERES</span><h3>Poderes gerais e escolhas</h3><p>Adicione poderes, talentos e habilidades adquiridas durante a campanha.</p></div><div className="guide-card"><span>HABILIDADES ESPECIAIS</span><h3>Outros efeitos</h3><p>Espaço para habilidades concedidas por itens, eventos ou decisões do mestre.</p></div></div><div className="panel-note"><Sparkles size={16}/><span>Esta seção será ligada às escolhas de raça, classe e progressão do personagem.</span></div></>}
          {tab==='guias' && <><PanelTitle kicker="MANUAL DA CAMPANHA" title="Guias e referências" code="06 · GUIAS"/><div className="guide-layout"><section className="guide-section"><span className="eyebrow">ORIGENS</span><h3>Raças</h3><div className="guide-entry"><b>Alien</b><p>Adaptação extraterrestre: uma vez por cena, pode pedir ao mestre uma pista simples sobre algo desconhecido.</p></div><div className="guide-entry"><b>Humano</b><p>Improviso: uma vez por cena, recebe +1 em um teste de perícia escolhido antes de rolar.</p></div><div className="guide-entry"><b>Híbrido (animais que falam)</b><p>Instinto animal: escolha um sentido aguçado; recebe +1 em testes em que esse sentido ajude.</p></div></section><section className="guide-section"><span className="eyebrow">FUNÇÕES</span><h3>Classes</h3><div className="guide-two-col">{[['Místico de TikTok','Energia de cristal: uma vez por cena, pode tentar acalmar alguém com uma frase mística. O mestre decide se isso ajuda.'],['Maromba','Força no shape: uma vez por cena, recebe +1 em um teste de força física.'],['Cachaceiro','Já vi coisa pior: uma vez por cena, recebe +1 em um teste para resistir à tontura, enjoo ou situação semelhante.'],['CLT Sofredor','Hora extra: uma vez por sessão, pode repetir um teste relacionado a trabalho, rotina ou tarefa cansativa.'],['Conspiracionista','Eu sabia!: uma vez por sessão, pode fazer ao mestre uma pergunta simples sobre uma suspeita ou detalhe estranho da cena.'],['Paranóico','Olhos nas costas: uma vez por cena, recebe +1 em um teste para perceber perigo ou notar que algo está fora do lugar.'],['Malandro','Lábia de vendedor: uma vez por cena, recebe +1 em um teste para enrolar, blefar ou negociar.'],['Repositor de Estoque','Conhece os corredores: dentro de um mercado ou estoque, recebe +1 em testes para localizar, organizar ou alcançar produtos.'],['Macumbeiro','De boa: uma vez por cena, pode receber +1 em um teste para manter a calma diante de uma situação estressante.'],['Etiquetador','Preço errado?: uma vez por cena, recebe +1 em um teste para notar detalhes, números, etiquetas ou pequenas alterações.']].map(([n,d])=><div className="guide-entry" key={n}><b>{n}</b><p>{d}</p></div>)}</div></section></div><div className="panel-note"><BookUser size={16}/><span>Os guias são referências da campanha. O conteúdo pode ser ampliado e revisado pelo mestre.</span></div></>}
          {tab==='inventario' && <><PanelTitle kicker="PERTENCES" title="Inventário e equipamentos" code="04 · ITENS"/><div className="skills-placeholder"><Package size={28}/><b>Nenhum item registrado</b><span>Equipamentos, consumíveis, dinheiro e demais pertences do personagem ficarão nesta seção.</span></div></>}
          {tab==='historico' && <><PanelTitle kicker="REGISTROS" title="Histórico do colaborador" code="05 · HISTÓRICO"/><div className="history-grid"><div className="history-card"><span>HISTÓRIA / LORE</span><p>A história do personagem será registrada aqui.</p></div><div className="history-card"><span>OBSERVAÇÕES DO MESTRE</span><p>Este espaço poderá receber anotações e registros da campanha.</p></div></div></>}
        </div>
      </div>
    </section>
    <div className="sheet-footer"><span><LockKeyhole size={13}/> Acesso individual protegido</span><span>VISUALIZAÇÃO DE DEMONSTRAÇÃO · DADOS AINDA NÃO SALVOS</span></div>
  </main></div>;
}
function AttributeCard({name,abbr}:{name:string;abbr:string}) {
  const [value,setValue] = useState(0);
  const update = (next:number) => setValue(Math.max(0,Number.isFinite(next)?Math.floor(next):0));
  return <div className="attribute-card">
    <span>{abbr}</span><b>{name}</b>
    <div className="attribute-control">
      <button type="button" aria-label={'Diminuir '+name} onClick={()=>update(value-1)}>−</button>
      <input aria-label={name} type="number" min="0" step="1" value={value} onChange={e=>update(Number(e.target.value))}/>
      <button type="button" aria-label={'Aumentar '+name} onClick={()=>update(value+1)}>+</button>
    </div>
    <small>Modificador: —</small>
  </div>;
}
function PanelTitle({kicker,title,code}:{kicker:string;title:string;code:string}) { return <div className="panel-title"><div><span className="eyebrow">{kicker}</span><h2>{title}</h2></div><span className="panel-code">{code}</span></div>; }
function InfoTile({label,value,icon}:{label:string;value:string;icon:React.ReactNode}) { return <div className="info-tile"><div className="info-icon">{icon}</div><div><span>{label}</span><b>{value}</b></div></div>; }

function MasterHome({onLogout}:{onLogout:()=>void}) { const [query,setQuery]=useState(''); return <div className="app-shell"><Topbar role="ADMINISTRAÇÃO · MESTRE" onLogout={onLogout}/><main className="content"><div className="page-kicker">GESTÃO DE PESSOAS <span>/</span> VISÃO GERAL</div><div className="welcome-row"><div><span className="eyebrow">PAINEL ADMINISTRATIVO</span><h1>Central de colaboradores</h1><p className="subhead">Acompanhe os jogadores e consulte os registros da campanha.</p></div><span className="admin-seal"><ShieldCheck size={17}/> ACESSO DO MESTRE</span></div><div className="stats-grid"><Stat icon={<Users/>} label="JOGADORES CADASTRADOS" value="—"/><Stat icon={<FileText/>} label="FICHAS REGISTRADAS" value="—"/><Stat icon={<BadgeCheck/>} label="CAMPANHA" value="ATIVA"/></div><section className="directory"><div className="directory-head"><div><span className="eyebrow">QUADRO DE PESSOAL</span><h2>Jogadores e fichas</h2></div><span className="count-label">LISTAGEM DE ACESSOS</span></div><div className="directory-tools"><div className="search-box"><Search size={17}/><input placeholder="Buscar jogador ou personagem" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="outline-button" disabled><Users size={16}/> Novo jogador</button></div><div className="table-wrap"><table><thead><tr><th>JOGADOR</th><th>PERSONAGEM</th><th>STATUS</th><th>FICHA</th></tr></thead><tbody><tr><td colSpan={4}><div className="table-empty"><div><ClipboardList size={25}/></div><b>Nenhum jogador cadastrado ainda</b><span>Quando as contas forem criadas, os jogadores aparecerão nesta lista.</span></div></td></tr></tbody></table></div><div className="directory-foot"><span><Boxes size={15}/> DADOS DA CAMPANHA</span><span>CADASTROS VISÍVEIS AO MESTRE</span></div></section></main></div>; }
function Stat({icon,label,value}:{icon:React.ReactNode;label:string;value:string}) { return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>; }
