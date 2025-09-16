import * as React from "react"

export const FishMascot = (props: React.SVGProps<SVGSVGElement>) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 100 100" 
    aria-hidden="true"
    {...props}
  >
    <g fill="currentColor">
        {/* Body */}
        <path d="M85.3,42.7c-2.3-6.1-8-10.4-14.5-10.4c-8.3,0-15.5,5.8-17.7,13.8c-0.3,1-0.5,2.1-0.5,3.1c0,1.1,0.2,2.1,0.5,3.1 c2.2,8,9.4,13.8,17.7,13.8c6.5,0,12.2-4.3,14.5-10.4c1.1-2.9,1.7-6.1,1.7-9.3S86.4,45.6,85.3,42.7z"/>
        {/* Tail */}
        <path d="M86,52H32c-3.3,0-6-2.7-6-6s2.7-6,6-6h54c-0.6,4-0.6,8,0,12z"/>
        {/* Eye */}
        <circle cx="20" cy="46" r="8" fill="#fff"/>
        <circle cx="20" cy="46" r="4" fill="#333"/>
        {/* Fins */}
        <path d="M38,40c-4.4,0-8-3.6-8-8s3.6-8,8-8h16c4.4,0,8,3.6,8,8S58.4,40,54,40H38z" fillOpacity="0.8"/>
        <path d="M38,68c-4.4,0-8-3.6-8-8s3.6-8,8-8h24c4.4,0,8,3.6,8,8S66.4,68,62,68H38z" fillOpacity="0.8"/>
    </g>
  </svg>
)
