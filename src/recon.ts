import { GestureRecognizer, FilesetResolver, DrawingUtils, type GestureRecognizerResult } from "@mediapipe/tasks-vision"
import { html, LitElement } from "lit"
import { customElement, query } from "lit/decorators.js"

interface GestureDetail {
  category: string
}

export type GestureEvent = CustomEvent<GestureDetail>

@customElement('rps-recon')
export class Recon extends LitElement {
  @query('#video') video!: HTMLVideoElement
  @query('#canvas') canvas!: HTMLCanvasElement
  ctx!: CanvasRenderingContext2D
  drawing!: DrawingUtils

  running = false
  facingMode: 'user' | 'environment' = 'user'
  private gestureRecognizer!: GestureRecognizer
  lastResult?: string

  protected render() {
    return html`
       <div id="media">
         <button id="flip" @click=${this.flipCamera}>Flip Camera</button>
         <video id="video" autoplay @loadeddata=${this.start}></video>
         <canvas id="canvas"></canvas>
       </div>
    `
  }

  constructor() {
    super()
    this.loadModel()
  }

  firstUpdated() {
    this.switch(this.facingMode)
    this.ctx = this.canvas.getContext('2d')!
    this.drawing = new DrawingUtils(this.ctx)
  }

  private onFrame() {
    if (!this.running) { this.clearCanvas(); return }
    const result = this.gestureRecognizer.recognizeForVideo(this.video, Date.now())
    if (result.gestures.length > 0 && this.lastResult !== result.gestures[0][0].categoryName) {
      this.lastResult = result.gestures[0][0].categoryName
      this.dispatchEvent(new CustomEvent('gesture',
        { detail: { category: this.lastResult } }))
    }
    this.drawHands(result)
    requestAnimationFrame(() => this.onFrame())
  }

  private async switch(facingMode: 'user' | 'environment') {
    this.running = false
    if (this.video.srcObject)
      (this.video.srcObject as MediaStream).getTracks()
        .forEach(track => track.stop())
    this.video.srcObject = await navigator.mediaDevices
      // @ts-expect-error
      .getUserMedia({ video: { facingMode: facingMode, torch: true } })
    this.facingMode = facingMode
    this.running = true
  }

  private async loadModel() {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm")
    this.gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "/gesture_recognizer.task",
        delegate: "GPU"
      }, runningMode: "VIDEO",
    })
  }

  private start() {
    this.canvas.width = this.video.videoWidth
    this.canvas.height = this.video.videoHeight
    requestAnimationFrame(() => this.onFrame())
  }

  private flipCamera() {
    this.switch(this.facingMode === 'user' ? 'environment' : 'user')
  }

  private drawHands(result: GestureRecognizerResult) {
    this.ctx.save()
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    if (result.landmarks)
      for (const landmarks of result.landmarks) {
        this.drawing.drawConnectors(landmarks,
          GestureRecognizer.HAND_CONNECTIONS, { color: '#31748f', lineWidth: 5 })
        this.drawing.drawLandmarks(landmarks, { color: '#eb6f92', lineWidth: 2 })
      }
    this.ctx.restore()
  }

  private clearCanvas() {
    this.ctx.save()
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.ctx.restore()
  }
}
