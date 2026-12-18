// Round avatar: shows the uploaded photo if there is one, else the user's initial.
function Avatar({ user, size = 30, className = '' }) {
  const initial = (user?.fullName || 'G').trim().charAt(0).toUpperCase() || 'G'
  const style = { width: size, height: size, flex: `0 0 ${size}px`, fontSize: `${Math.round(size * 0.4)}px` }
  return (
    <div className={`user-avatar ${className}`} style={style}>
      {user?.avatar ? <img src={user.avatar} alt="" /> : initial}
    </div>
  )
}

export default Avatar
