/**
 * 品牌标记：一本摊开的几何书本。
 * 只用几何图形表达“书页 + 书脊”，不带任何文字或旧标识。
 */
export function Mark() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" role="img" aria-label="数理自学实验室">
      <rect width="40" height="40" rx="12" fill="#16755e" />
      <g fill="none" stroke="#edfff3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 14.2V29.4" />
        <path d="M20 14.2C17.4 12.4 14.2 11.6 10.6 11.6V26.6C14.2 26.6 17.4 27.4 20 29.4" />
        <path d="M20 14.2C22.6 12.4 25.8 11.6 29.4 11.6V26.6C25.8 26.6 22.6 27.4 20 29.4" />
      </g>
      <circle cx="14.6" cy="18.6" r="1.6" fill="#ffd57e" />
      <circle cx="25.4" cy="21.8" r="1.6" fill="#93d6ad" />
    </svg>
  )
}
export function CourseIcon({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden>
      <rect width="44" height="44" rx="12" fill={['#def3e9', '#e9eefa', '#ffeddc'][n % 3]} />
      {n % 3 === 0 ? (
        <g strokeWidth="1.9">
          <circle cx="17" cy="22" r="10" fill="#88d5b6" fillOpacity=".5" stroke="#218363" />
          <circle cx="27" cy="22" r="10" fill="#f6c77f" fillOpacity=".55" stroke="#de8b33" />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path d="M9 28H35 M19 9V36" stroke={n % 3 === 1 ? '#8299c9' : '#d0a278'} strokeWidth="1.4" />
          <path
            d={n % 3 === 1 ? 'M10 13 Q21 50 34 11' : 'M9 34 Q24 35 32 10'}
            stroke={n % 3 === 1 ? '#4d75cd' : '#db8238'}
            strokeWidth="2.3"
          />
          {n % 3 === 2 && (
            <>
              <path d="M14 34L36 12" stroke="#be692f" strokeWidth="1.8" />
              <circle cx="25" cy="23" r="3" fill="#be692f" />
            </>
          )}
        </g>
      )}
    </svg>
  )
}
