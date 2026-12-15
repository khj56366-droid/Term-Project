import teamImage from '../assets/menu-team.png'
import playersImage from '../assets/menu-players.png'
import goalsImage from '../assets/menu-goals.png'

const images = { team: teamImage, players: playersImage, goals: goalsImage }

// 사진이 없는 메뉴는 이모지를 그대로 보여줌
export default function MenuIcon({ id, emoji, large = false }) {
  const src = images[id]
  if (!src) return emoji
  const className = large ? 'thumb-front' : 'menu-image'
  return <img className={className} src={src} alt="" />
}
