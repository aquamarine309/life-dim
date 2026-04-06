// gameFramework.js
import Vue from "./vue.js";

window.Vue = Vue;

const player = {
  life: 1,
  dim: new Array(8).fill(0).map(() => ({
    amount: 0,
    time: 0
  })),
  autoGen: 0,
  lessCD: 0
};

const app = new Vue({
  el: "#app",
  data() {
    return {
      player: player,
      maxUnlocked: 0,
      info: true,
      autobuyer: false,
      prodLower: false,
      multiProd: false,
      bugFixed: false
    };
  },
  created() {
    this._lastUpdate = Date.now();
  },
  methods: {
    updateGame(diff) {
      if (isNaN(this.player.life)) return;
      for (let i = 0; i < this.player.dim.length; i++) {
        const slot = this.player.dim[i];
        if (slot.amount === 0) continue;
        slot.time += diff / 1000;
        if (this.player.autoGen <= i) {
          slot.time = Math.min(this.getDimCD(i), slot.time);
        }
        this.player.life += this.getProd(i) * diff / 1000;
        if (this.player.autoGen > i) this.next(i);
      }
      if (this.autobuyer) this.purchase(0);
    },
    getDimCD(x) {
      return 5 * (10 ** x) / Math.sqrt(this.player.dim[x].amount) / Math.pow(2, this.player.lessCD);
    },
    getDimText(x) {
      if (this.player.dim[x].amount === 0) return "没有维度";
      const cd = this.getDimCD(x);
      if (this.player.dim[x].time >= cd) return "生产";
      return `${this.format(this.player.dim[x].time, 1)}s/${this.format(cd, 1)}s`;
    },
    gameLoop() {
      const now = Date.now();
      const diff = now - this._lastUpdate;
      this._lastUpdate = now;
      if (diff > 0) {
        this.updateGame(diff);
      }
    },
    next(x) {
      if (this.player.dim[x].amount === 0) return;
      if (this.player.dim[x].time < this.getDimCD(x)) return;
      const d = Math.min(Math.floor(this.player.dim[x].time / this.getDimCD(x)), this.player.dim[x].amount);
      this.player.dim[x + 1].amount += d * (this.multiProd ? x + 1 : 1);
      if (this.prodLower && x >= 1) {
        this.player.dim[Math.floor(Math.random() * x)].amount += 10 * d;
      }
      this.player.dim[x].amount -= d;
      this.player.dim[x].time = 0;
      this.maxUnlocked = Math.max(this.maxUnlocked, x + 1);
    },
    getDimCost(x) {
      return Math.pow(5 + 3 * x, this.player.dim[x].amount + x);
    },
    getProd(x) {
      return Math.pow(this.player.dim[x].amount * x * Math.pow(80, Math.max(x - 3, 0)), 2) / 4;
    },
    buyAutobuyer(cost) {
      if (this.player.life < cost || this.autobuyer) return;
      this.player.life -= cost;
      this.autobuyer = true;
    },
    buyProdLower(cost) {
      if (this.player.life < cost || this.prodLower) return;
      this.player.life -= cost;
      this.prodLower = true;
    },
    getAutoGenCost() {
      return Math.pow(1e4, 1 + this.player.autoGen);
    },
    buyAutoGen() {
      if (this.player.life < this.getAutoGenCost()) return;
      this.player.life -= this.getAutoGenCost();
      this.player.autoGen++;
    },
    getLessCDCost() {
      return 1e5 * Math.pow(10, this.player.lessCD);
    },
    buyLessCD() {
      if (this.player.life < this.getLessCDCost()) return;
      this.player.life -= this.getLessCDCost();
      this.player.lessCD++;
    },
    buyMultiProd(cost) {
      if (this.player.life < cost || this.multiProd) return;
      this.player.life -= cost;
      this.multiProd = true;
    },
    purchase(x) {
      const cost = this.getDimCost(x);
      if (this.player.life < cost) return;
      this.player.life -= cost;
      this.player.dim[x].amount++;
    },
    saveGame() {
      const saveData = JSON.parse(JSON.stringify(this.player));
      localStorage.setItem('gameSave', JSON.stringify(saveData));
      console.log('游戏已存档');
    },

    loadGame() {
      const raw = localStorage.getItem('gameSave');
      if (!raw) return;
      const saved = JSON.parse(raw);
      this.player.life = saved.life;
      for (let i = 0; i < this.player.dim.length; i++) {
        if (saved.dim[i]) {
          this.player.dim[i].amount = saved.dim[i].amount;
          this.player.dim[i].time = saved.dim[i].time;
        }
      }
      console.log('读档完成');
    },
    format(x, places = 0, noNaN = false) {
      if (isNaN(this.player.life) && !noNaN) return "⚠︎";
      if (x >= 1e4) return x.toExponential(places).replace("+", "");
      return x.toFixed(places);
    }
  },
  mounted() {
    setInterval(() => this.gameLoop(), 33);
  }
});

export { app, player };