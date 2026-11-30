import './style.css'
import { mountApp, seedFromUrl } from './ui/app'

const app = document.querySelector<HTMLDivElement>('#app')
if (app) mountApp(app, seedFromUrl())
