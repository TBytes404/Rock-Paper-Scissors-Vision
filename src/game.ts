import { Net } from "./net"

export class Game {
  gestures: NodeListOf<HTMLElement>
  opposition: HTMLImageElement
  message: HTMLElement
  scores: NodeListOf<HTMLElement>
  match: HTMLElement
  game: HTMLElement
  vscomputer: HTMLInputElement
  vsplayer: HTMLElement
  singleplayer: HTMLElement
  multiplayer: HTMLElement
  play: HTMLButtonElement
  share: HTMLButtonElement
  join: HTMLButtonElement

  paused: boolean
  gestureNames: string[]
  displayTexts: string[]
  stableGestureIdx: number
  private loop?: NodeJS.Timeout
  private net: Net

  constructor(app: Element) {
    this.match = app.querySelector("#match")!
    this.vscomputer = app.querySelector('#vscomputer')!
    this.vsplayer = app.querySelector('#vsplayer')!
    this.singleplayer = app.querySelector('#singleplayer')!
    this.multiplayer = app.querySelector('#multiplayer')!
    this.play = app.querySelector("#play")!
    this.game = app.querySelector("#game")!
    this.gestures = app.querySelectorAll("#gestures>li")
    this.opposition = app.querySelector("#opposition")!
    this.message = app.querySelector("#message")!
    this.scores = app.querySelectorAll("#scores>li>span")!
    this.share = app.querySelector("#share")!
    this.join = app.querySelector("#join")!
    this.paused = false
    this.gestureNames = ["rock", "paper", "scissors"]
    this.displayTexts = ["It's a Tie!", "You Win!", "You Lose!"]
    this.stableGestureIdx = this.randomGestureIdx()
    this.net = new Net(app)
  }

  update(gesture: string) {
    let idx = this.gestureNames.indexOf(gesture)
    if (idx === -1 || idx === this.stableGestureIdx || this.paused) return
    this.gestures[idx].classList.add("active")
    this.gestures[this.stableGestureIdx].classList.remove("active")
    this.stableGestureIdx = idx
  }

  setup() {
    this.gestures[this.stableGestureIdx].classList.add("active")
    for (let idx = 0; idx < this.gestures.length; idx++)
      this.gestures[idx].onclick = () => this.update(this.gestureNames[idx])

    this.play.onclick = () => this.startSinglePlayer()
    this.vscomputer.onclick = () => {
      this.singleplayer.hidden = false
      this.multiplayer.hidden = true
    }

    this.setupMultiplayer()
    this.vsplayer.onclick = () => {
      this.singleplayer.hidden = true
      this.multiplayer.hidden = false
    }

    this.share.onclick = async () => {
      await navigator.clipboard.writeText(this.net.url.toString())
      this.share.innerText = "Copied ✅"
      await navigator.share({
        title: "Game Invite", url: this.net.url.toString(),
        text: `Play Rock Paper Scissors online — just use your hands!
        \r🖐✌️✊Challenge your friends in real-time!\n\n`,
      })
      this.vscomputer.checked = true
      this.singleplayer.hidden = false
      this.multiplayer.hidden = true
    }

    this.join.onclick = () => {
      this.net.join()
      this.join.innerText = "Joining..."
      this.join.disabled = true
      setTimeout(() => {
        this.join.innerText = "Join"
        this.join.disabled = false
      }, 8000)
    }
  }

  randomGestureIdx() {
    return Math.floor(Math.random() * this.gestureNames.length)
  }

  private startSinglePlayer() {
    this.start("Playing against the Computer!")
    this.loop = setInterval(() => {
      this.pause()
      this.evaluate(this.randomGestureIdx())
      setTimeout(() => this.resume(), 4000)
    }, 8000)
  }

  private setupMultiplayer() {
    this.net.onOpen = () => {
      this.start("Player has Joined the Game!")
      if (this.net.isHost)
        this.loop = setInterval(() => {
          this.pause()
          this.net.send(this.stableGestureIdx)
        }, 8000)
    }
    this.net.onData = (data: any) => {
      this.evaluate(data)
      if (!this.net.isHost) {
        this.pause()
        this.net.send(this.stableGestureIdx)
      }
      setTimeout(() => this.resume(), 4000)
    }
    this.net.onClose = () => {
      this.net.close()
      this.stop()
    }
    this.net.setup()
  }

  private evaluate(oppositionIdx: number) {
    const winnerIdx = (this.stableGestureIdx - oppositionIdx + 3) % 3
    this.message.textContent = this.displayTexts[winnerIdx]
    this.opposition.src = `/${this.gestureNames[oppositionIdx]}.webp`
    this.scores[winnerIdx].textContent =
      (parseInt(this.scores[winnerIdx].textContent!) + 1).toString()
    speechSynthesis.speak(
      new SpeechSynthesisUtterance(this.displayTexts[winnerIdx]))
  }

  private start(msg: string) {
    clearInterval(this.loop)
    this.loop = undefined
    this.match.hidden = true
    this.game.hidden = false
    this.opposition.src = "/loading.webp"
    for (const li of this.scores) li.textContent = "0"
    this.message.textContent = msg
    speechSynthesis.speak(new SpeechSynthesisUtterance(msg))
  }

  private stop() {
    clearInterval(this.loop)
    this.loop = undefined
    this.match.hidden = false
    this.game.hidden = true
  }

  private resume() {
    this.paused = false
    this.gestures[this.stableGestureIdx].classList.remove("pause")
    this.opposition.src = "/loading.webp"
  }

  private pause() {
    this.paused = true
    this.gestures[this.stableGestureIdx].classList.add("pause")
  }
}


// const game = new Game(app)
// const recon = new Recon(app)
//
// recon.onResult = (r) => game.update(r)
// recon.start()
// game.setup()
//
// <div id="app">
//   <div id="container">
//     <div id="media">
//       <button id="flip">Flip Camera</button>
//       <video id="video" autoplay></video>
//       <canvas id="canvas"></canvas>
//     </div>
//     <div id="move">
//       <h2>Your Move</h2>
//       <ol id="gestures">
//         <li>Rock ✊</li>
//         <li>Paper 🖐️</li>
//         <li>Scissors ✌️</li>
//       </ol>
//     </div>
//     <div id="match">
//       <h2>Game Mode</h2>
//       <div class="radio-group">
//         <label for="vsplayer" class="radio">
//           <input type="radio" name="match" value="multiplayer" id="vsplayer" checked>
//           <span>VS Player</span>
//         </label>
//         <label for="vscomputer" class="radio">
//           <input type="radio" name="match" value="singleplayer" id="vscomputer">
//           <span>VS Computer</span>
//         </label>
//       </div>
//       <div id="multiplayer">
//         <p class="help-text">Share this ID with your friend.</p>
//         <div>
//           <h4 id="hostid"></h4>
//           <button id="share">Share</button>
//         </div>
//         <p class="help-text">Paste your friend's ID here.</p>
//         <div>
//           <textarea id="peerid" type="text" cols="36" placeholder="Peer ID"></textarea>
//           <button id="join">Join</button>
//         </div>
//       </div>
//       <div id="singleplayer" hidden>
//         <p class="help-text">Play with the computer until your friend joins.</p>
//         <button id="play">Play</button>
//       </div>
//     </div>
//     <div id="game" hidden>
//       <h2>Opposition</h2>
//       <img id="opposition" alt="Opposition">
//       <h1 id="message"></h1>
//     </div>
//     <ol id="scores">
//       <li>Ties: <span>0</span></li>
//       <li>Wins: <span>0</span></li>
//       <li>Losses: <span>0</span></li>
//     </ol>
//   </div>
//   <div id="pwa-toast" role="alert" aria-labelledby="toast-message">
//     <div class="message">
//       <span id="toast-message"></span>
//     </div>
//     <div class="buttons">
//       <button id="pwa-refresh" type="button">
//         Reload
//       </button>
//       <button id="pwa-close" type="button">
//         Close
//       </button>
//     </div>
//   </div>
// </div>
