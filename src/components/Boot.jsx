/* boot loader: the engine fills the pixel grid, runs the counter and hides it when done */
export default function Boot({ meta, error }) {
  return (
    <div className="boot" id="boot" aria-hidden="true">
      <div className="boot-grid" id="bootGrid"></div>
      <div className="boot-ui">
        <div className="boot-line"><span className="px">{meta.initials}</span><span>/ portfolio {meta.version}</span></div>
        <div className="boot-count"><span id="bootNum">00</span><small>%</small></div>
        <div className="boot-bar"><i id="bootBar"></i></div>
        <div className="boot-line dim"><span>{error ? "error: couldn't load the profile, please refresh" : meta.bootLine}</span></div>
      </div>
    </div>
  );
}
