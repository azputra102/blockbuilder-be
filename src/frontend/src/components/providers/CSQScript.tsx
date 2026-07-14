import Script from "next/script"

const csqTag = process.env.NEXT_PUBLIC_CSQ_TAG || '3d07882cc28ec'
const shouldLoad = Boolean(csqTag)

export function CSQScript() {
  if (!shouldLoad) return null

  return (
    <Script
      id="csq-init"
      strategy="afterInteractive"
      src={`https://t.contentsquare.net/uxa/${csqTag}.js`}
    />
  )
}

