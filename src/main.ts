import { html, LitElement } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { type GestureEvent } from './recon'

@customElement('rps-app')
export class App extends LitElement {
  @state() gesture?: string

  updateGesture({ detail }: GestureEvent) {
    this.gesture = detail.category
  }

  protected render() {
    return html`
      <rps-recon @gesture="${this.updateGesture}"></rps-recon>

      <p>${this.gesture ?? "none"}</p>
    `
    //TODO:// add <pwa-badge>
  }
}
