// Season-only backdrop behind the whole app. Decorative: no pointer events,
// and the only animation is a compositor-only (transform) snowfall.
export const FestiveBackdrop = () => (
  <div className="festive-backdrop" aria-hidden="true">
    <div className="festive-stars" />
    <div className="festive-snow festive-snow-far" />
    <div className="festive-snow festive-snow-near" />
    <svg className="festive-village" viewBox="0 0 1200 160" preserveAspectRatio="xMidYMax slice">
      <path fill="#0c3d2b" d="M0 100C180 55 330 120 520 92s330-55 680 4v64H0z" />
      <g fill="#021009">
        <path d="M0 132C200 110 380 142 620 126s390-14 580 6v28H0z" />
        {[40, 118, 330, 372, 760, 1010, 1052, 1150].map((x, i) => (
          <path key={x} d={`M${x} ${62 + (i % 3) * 14}l20 34h-10l18 30h-56l18-30h-10z`} />
        ))}
        <path d="M180 136v-30l26-20 26 20v30zM244 136v-24l20-16 20 16v24zM850 136v-28l24-20 24 20v28zM912 136v-46l10-26 10 26v46z" />
      </g>
      <g fill="#ffd978">
        {[196, 216, 258, 866, 888, 918].map((x) => <rect key={x} x={x} y="114" width="7" height="9" rx="1" />)}
      </g>
    </svg>
  </div>
);
