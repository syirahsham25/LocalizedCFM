export default function AuthCard({ title, children }) {
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-900 to-brand-600 p-4">
      <div className="card w-full max-w-md space-y-4">
        <h1 className="text-3xl font-bold text-brand-900">{title}</h1>
        {children}
      </div>
    </div>
  )
}