import Logo from './Logo'

const background = {
  backgroundImage: 'linear-gradient(135deg, rgb(59 7 100 / 0.88), rgb(124 58 237 / 0.6)), url(/login-bg.jpg)',
}

export default function AuthCard({ title, children }) {
  return (
    <div style={background} className="min-h-screen grid place-items-center bg-brand-900 bg-cover bg-center p-4">
      <div className="card w-full max-w-md space-y-4">
        <div className="flex justify-center text-brand-900"><Logo /></div>
        <h1 className="text-3xl font-bold text-brand-900">{title}</h1>
        {children}
      </div>
    </div>
  )
}