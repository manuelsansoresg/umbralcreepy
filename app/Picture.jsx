export default function Picture({ id, clue }) {
  return (
    <div
      className="picture"
      style={{
        backgroundImage:
          id === 0 && clue === 0
            ? "url(/start.webp)"
            : "url(/" + Math.floor(id / 4) + ".webp)",
        backgroundPosition: clue * 50 + "% " + ((id % 4) * 100) / 3 + "%",
        backgroundSize: id === 0 && clue === 0 ? "cover" : "300% 400%",
      }}
    />
  );
}
