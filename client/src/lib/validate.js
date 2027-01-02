export const passwordHint = 'At least 8 characters, with letters and numbers'
export const checkPassword = (password, confirm) => {
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) return `Password: ${passwordHint.toLowerCase()}.`
  if (password !== confirm) return 'The two passwords do not match.'
  return ''
}
export const checkDetails = ({ full_name, contact_no, address }) => {
  if (full_name.trim().length < 2) return 'Enter your full name.'
  if (!/^\+?[0-9 -]{9,15}$/.test(contact_no.trim())) return 'Enter a valid contact number, such as 012-3456789.'
  if (!address.trim()) return 'Enter your address.'
  return ''
}