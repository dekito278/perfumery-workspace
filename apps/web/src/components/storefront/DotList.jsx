// "WOODY FLORAL · LIMITED", "CITRUS · MUSK · RINGAN": a list joined by dots that never leaves a dot hanging at
// the end of a line. Each item keeps its dot in front of it and does not break inside, so a narrow card
// wraps as "WOODY FLORAL" / "· LIMITED" instead of "WOODY FLORAL ·" / "LIMITED" (30 Dec 2026).
const DotList = ({ items }) => {
  const list = (Array.isArray(items) ? items : String(items || '').split(' · ')).map((item) => String(item || '').trim()).filter(Boolean);
  return list.map((item, index) => (
    <span key={`${index}-${item}`}>
      {index ? ' ' : null}
      <span className="whitespace-nowrap">{index ? '· ' : null}{item}</span>
    </span>
  ));
};

export default DotList;
