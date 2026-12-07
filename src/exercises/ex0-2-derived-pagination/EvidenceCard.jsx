export function EvidenceCard({ clip }) {
  const { title, tag, fps } = clip;

  return (
    <article>
      <h3>{title}</h3>
      <p>{tag}</p>
      <p>{`${fps} fps`}</p>
    </article>
  );
}