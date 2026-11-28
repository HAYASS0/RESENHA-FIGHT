const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const btnIniciar = document.getElementById("btnIniciar");
const placarDiv = document.getElementById("placar");
const infoRoundDiv = document.getElementById("infoRound");
const modoJogador2Select = document.getElementById("modoJogador2Select");
const dificuldadeIASelect = document.getElementById("dificuldadeIASelect");
const mapaSelect = document.getElementById("mapaSelect");

const GRAVIDADE = 0.7;

// Sons
const somAtaque = new Audio("sounds_game/attack.wav");
const somBloqueio = new Audio("sounds_game/block.wav");
const somPulo = new Audio("sounds_game/jump.wav");
const somVitoria = new Audio("sounds_game/victory.wav");
const somDerrota = new Audio("sounds_game/defeat.wav");
const musicaFundo = new Audio("music_game/background.mp3");
musicaFundo.loop = true;
musicaFundo.volume = 0.3;

// Lutador
class Lutador {
  constructor({ x, y, cor, controles, viradoEsquerda = false }) {
    this.x = x;
    this.y = y;
    this.larguraBase = 50;
    this.alturaBase = 100;
    this.cor = cor;
    this.viradoEsquerda = viradoEsquerda;

    this.velocidadeX = 0;
    this.velocidadeY = 0;

    this.vidaMaxima = 100;
    this.vida = this.vidaMaxima;

    this.energia = 0;
    this.energiaMaxima = 100;

    this.estaAtacando = false;
    this.estaBloqueando = false;
    this.usandoEspecial = false;

    this.caixaAtaque = { x: this.x, y: this.y, largura: 50, altura: 20 };

    this.controles = controles;
    this.teclas = { esquerda: false, direita: false, pular: false, atacar: false, bloquear: false };

    this.sequenciaAtaques = [];
    this.timeoutCombo = null;
    this.danoCombo = 10;

    this.frameAtual = 0;
    this.framesAndando = 6;
    this.tempoFrame = 0;
    this.tempoPorFrame = 100;
  }

  estaNoChao() { return this.y + this.alturaBase >= canvas.height; }

  desenhar() {
    // Cor do lutador
    if (this.usandoEspecial) {
      const alpha = (Math.sin(Date.now() / 100) + 1) / 2;
      ctx.fillStyle = `rgba(255, 165, 0, ${alpha.toFixed(2)})`;
    } else if (this.estaBloqueando) ctx.fillStyle = "cyan";
    else ctx.fillStyle = this.cor;

    let larguraAnim = this.larguraBase;
    let alturaAnim = this.alturaBase;

    // Animação andando
    if ((this.teclas.esquerda || this.teclas.direita) && !this.estaAtacando && !this.estaBloqueando) {
      this.tempoFrame += 16.67;
      if (this.tempoFrame >= this.tempoPorFrame) {
        this.frameAtual = (this.frameAtual + 1) % this.framesAndando;
        this.tempoFrame = 0;
      }
      const osc = Math.sin((this.frameAtual / this.framesAndando) * 2 * Math.PI);
      larguraAnim = this.larguraBase + osc * 5;
      alturaAnim = this.alturaBase - osc * 5;
    } else { this.frameAtual = 0; this.tempoFrame = 0; }

    let offsetX = 0;
    if (this.estaAtacando) offsetX = this.viradoEsquerda ? -10 : 10;

    ctx.fillRect(this.x + offsetX, this.y + (this.alturaBase - alturaAnim), larguraAnim, alturaAnim);

    // Caixa de ataque
    if (this.estaAtacando || this.usandoEspecial) {
      ctx.fillStyle = this.usandoEspecial ? "orange" : "yellow";
      ctx.fillRect(this.caixaAtaque.x + offsetX, this.caixaAtaque.y, this.caixaAtaque.largura, this.caixaAtaque.altura);
    }
  }

  atualizar() {
    this.desenhar();
    this.x += this.velocidadeX;
    this.y += this.velocidadeY;

    if (this.y + this.alturaBase + this.velocidadeY >= canvas.height) {
      this.velocidadeY = 0;
      this.y = canvas.height - this.alturaBase;
    } else this.velocidadeY += GRAVIDADE;

    this.caixaAtaque.x = this.viradoEsquerda ? this.x - this.caixaAtaque.largura : this.x + this.larguraBase;
    this.caixaAtaque.y = this.y + this.alturaBase / 2 - this.caixaAtaque.altura / 2;
  }

  atacar() {
    if (this.estaBloqueando || this.usandoEspecial) return;
    this.estaAtacando = true;
    this.sequenciaAtaques.push(Date.now());
    clearTimeout(this.timeoutCombo);
    this.timeoutCombo = setTimeout(() => this.sequenciaAtaques = [], 1000);
    setTimeout(() => this.estaAtacando = false, 150);
    this.danoCombo = this.sequenciaAtaques.length >= 3 ? 30 : 10;
    somAtaque.play();
  }

  especial() {
    if (this.energia >= this.energiaMaxima && !this.usandoEspecial) {
      this.usandoEspecial = true;
      this.energia = 0;
      setTimeout(() => this.usandoEspecial = false, 300);
      somAtaque.play();
    }
  }

  reset() {
    this.vida = this.vidaMaxima;
    this.energia = 0;
    this.x = this.cor === "blue" ? 100 : 650;
    this.y = 0;
    this.velocidadeX = 0;
    this.velocidadeY = 0;
    this.estaAtacando = false;
    this.estaBloqueando = false;
    this.usandoEspecial = false;
    this.sequenciaAtaques = [];
  }
}

// Colisão
function colisaoRetangular({ ret1, ret2 }) {
  return (
    ret1.x < ret2.x + ret2.larguraBase &&
    ret1.x + ret1.largura > ret2.x &&
    ret1.y < ret2.y + ret2.alturaBase &&
    ret1.y + ret1.altura > ret2.y
  );
}

// Lutadores
const jogador1 = new Lutador({ x: 100, y: 0, cor: "blue", viradoEsquerda: false, controles: { esquerda:"a", direita:"d", pular:"w", atacar:" ", bloquear:"s", especial:"e" } });
const jogador2 = new Lutador({ x: 650, y: 0, cor: "red", viradoEsquerda: true, controles: {} });

let jogoRodando = false;
let placar = { jogador1:0, jogador2:0 };
let roundAtual = 1;
const totalRounds = 3;
let roundEmAndamento = false;

const iaParams = {
  facil: { ataqueProb: 0.01, bloquearProb: 0.005, especialProb: 0.002, puloProb: 0.003, velocidade: 2 },
  medio: { ataqueProb: 0.02, bloquearProb: 0.01, especialProb: 0.01, puloProb: 0.005, velocidade: 3 },
  dificil: { ataqueProb: 0.04, bloquearProb: 0.02, especialProb: 0.02, puloProb: 0.008, velocidade: 4 }
};

// Placar e info
function atualizarPlacar() {
  placarDiv.textContent = `Round ${roundAtual}/${totalRounds} | Jogador1: ${placar.jogador1} | Jogador2: ${placar.jogador2}`;
}
function atualizarInfoRound(texto) { infoRoundDiv.textContent = texto; }

// Iniciar round
function iniciarRound() {
  roundEmAndamento = true;
  jogador1.reset();
  jogador2.reset();
  atualizarFundoMapa();
  atualizarInfoRound("Lute!");
  atualizarPlacar();
  jogoRodando = true;
  if (musicaFundo.paused) musicaFundo.play();
  loopDoJogo();
}

// Atualiza fundo do mapa
function atualizarFundoMapa() { canvas.style.backgroundImage = `url('${mapaSelect.value}')`; }

// Movimento jogadores
function atualizarMovimentoJogador1() {
  jogador1.velocidadeX = jogador1.teclas.esquerda ? -5 : jogador1.teclas.direita ? 5 : 0;
}
function atualizarMovimentoJogador2() {
  jogador2.velocidadeX = jogador2.teclas.esquerda ? -5 : jogador2.teclas.direita ? 5 : 0;
}

// IA
function IAadversario() {
  const params = iaParams[dificuldadeIASelect.value];
  const distancia = jogador1.x - jogador2.x;

  if (Math.abs(distancia) > 60) jogador2.velocidadeX = distancia > 0 ? params.velocidade : -params.velocidade;
  else {
    jogador2.velocidadeX = 0;
    if (!jogador2.estaAtacando && Math.random() < params.ataqueProb) jogador2.atacar();
    if (!jogador2.estaBloqueando && Math.random() < params.bloquearProb) { jogador2.estaBloqueando=true; somBloqueio.play(); setTimeout(()=>jogador2.estaBloqueando=false,500); }
    if (jogador2.energia>=jogador2.energiaMaxima && !jogador2.usandoEspecial && Math.random()<params.especialProb) jogador2.especial();
  }
  if (jogador2.estaNoChao() && Math.random() < params.puloProb) { jogador2.velocidadeY = -15; somPulo.play(); }
}

// Teclas
window.addEventListener("keydown", e => {
  if(!jogoRodando) return;
  const keys = [jogador1.controles, modoJogador2Select.value==="player"?jogador2.controles:{}];
  const lutadores = [jogador1, jogador2];

  for(let i=0;i<2;i++){
    const lut = lutadores[i];
    const cont = keys[i];
    if(!cont) continue;
    switch(e.key){
      case cont.esquerda: lut.teclas.esquerda=true; break;
      case cont.direita: lut.teclas.direita=true; break;
      case cont.pular: if(lut.estaNoChao()){ lut.velocidadeY=-15; somPulo.play(); } break;
      case cont.atacar: lut.atacar(); break;
      case cont.bloquear: lut.estaBloqueando=true; somBloqueio.play(); break;
      case cont.especial: lut.especial(); break;
    }
  }
});

window.addEventListener("keyup", e => {
  if(!jogoRodando) return;
  const keys = [jogador1.controles, modoJogador2Select.value==="player"?jogador2.controles:{}];
  const lutadores = [jogador1, jogador2];
  for(let i=0;i<2;i++){
    const lut = lutadores[i];
    const cont = keys[i];
    if(!cont) continue;
    switch(e.key){
      case cont.esquerda: lut.teclas.esquerda=false; break;
      case cont.direita: lut.teclas.direita=false; break;
      case cont.bloquear: lut.estaBloqueando=false; break;
    }
  }
});

// Iniciar botão
btnIniciar.addEventListener("click", ()=>{
  if(!jogoRodando){
    placar={jogador1:0,jogador2:0};
    roundAtual=1;

    if(modoJogador2Select.value==="player"){
      jogador2.controles={ esquerda:"ArrowLeft", direita:"ArrowRight", pular:"ArrowUp", atacar:"Enter", bloquear:"Shift", especial:"Control" };
    }else jogador2.controles={};

    iniciarRound();
    btnIniciar.disabled=true;
  }
});

// Loop principal
function loopDoJogo() {
  if(!roundEmAndamento) return;
  ctx.clearRect(0,0,canvas.width,canvas.height);

  if(modoJogador2Select.value==="ia") IAadversario();
  else atualizarMovimentoJogador2();

  atualizarMovimentoJogador1();

  jogador1.atualizar();
  jogador2.atualizar();

  // Colisão e dano
  if(jogador1.estaAtacando && colisaoRetangular({ret1:jogador1.caixaAtaque, ret2:jogador2})){
    let dano = jogador1.usandoEspecial?50:(jogador1.danoCombo||10);
    if(jogador2.estaBloqueando) dano=Math.floor(dano/2);
    jogador2.vida -= dano;
    jogador1.energia = Math.min(jogador1.energia+20,jogador1.energiaMaxima);
    jogador1.estaAtacando=false;
    jogador1.sequenciaAtaques=[];
  }
  if(jogador2.estaAtacando && colisaoRetangular({ret1:jogador2.caixaAtaque, ret2:jogador1})){
    let dano = jogador2.usandoEspecial?50:(jogador2.danoCombo||10);
    if(jogador1.estaBloqueando) dano=Math.floor(dano/2);
    jogador1.vida -= dano;
    jogador2.energia = Math.min(jogador2.energia+20,jogador2.energiaMaxima);
    jogador2.estaAtacando=false;
    jogador2.sequenciaAtaques=[];
  }

  // Barras vida e energia
  ctx.fillStyle="red";
  ctx.fillRect(20,20,jogador1.vida*2,20);
  ctx.fillRect(canvas.width-20-jogador2.vida*2,20,jogador2.vida*2,20);
  ctx.fillStyle="cyan";
  ctx.fillRect(20,50,jogador1.energia*2,10);
  ctx.fillRect(canvas.width-20-jogador2.energia*2,50,jogador2.energia*2,10);

  // Fim round
  if(jogador1.vida<=0 || jogador2.vida<=0){
    roundEmAndamento=false;
    jogoRodando=false;
    const vencedorRound=jogador1.vida>0?"Jogador 1":"Jogador 2";
    if(vencedorRound==="Jogador 1") placar.jogador1++; else placar.jogador2++;
    if(vencedorRound==="Jogador 1") somVitoria.play(); else somDerrota.play();
    atualizarInfoRound(`${vencedorRound} venceu o round!`);
    atualizarPlacar();
    setTimeout(()=>{
      roundAtual++;
      if(roundAtual>totalRounds){
        const vencedorFinal = placar.jogador1>placar.jogador2?"Jogador 1":"Jogador 2";
        alert(`Fim do jogo! ${vencedorFinal} venceu!`);
        btnIniciar.disabled=false;
        atualizarInfoRound("Clique em Iniciar para jogar novamente");
      }else iniciarRound();
    },2000);
  } else requestAnimationFrame(loopDoJogo);
}
