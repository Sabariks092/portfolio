import { Fragment } from "react";

/* content is rendered twice so the band loops seamlessly (the engine moves it) */
function Track({ items, sep, dir }) {
  const once = items.map((t, i) => <Fragment key={i}><span>{t}</span><b>{sep}</b></Fragment>);
  return <div className="band-track" data-marquee={dir}>{once}{items.map((t, i) => <Fragment key={"d" + i}><span>{t}</span><b>{sep}</b></Fragment>)}</div>;
}

export default function Marquee({ data }) {
  const { tech, mottos } = data.marquee;
  return (
    <div className="bands" aria-hidden="true">
      <div className="band band-ink"><Track items={tech} sep="✦" dir="1" /></div>
      <div className="band band-neon"><Track items={[...mottos, ...mottos]} sep="■" dir="-1" /></div>
    </div>
  );
}
