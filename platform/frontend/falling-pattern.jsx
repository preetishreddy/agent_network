import React from 'react';

// Falling pattern — radial-gradient streaks that drift downward,
// with a dotted overlay producing the characteristic "starfield + grid" look.
// Reimplemented in vanilla React from the reference component.
const FallingPattern = ({
  color = "var(--accent)",
  backgroundColor = "var(--bg)",
  duration = 150,
  blurIntensity = "1em",
  density = 1,
  style = {},
}) => {
  // Build the radial-gradient streak layers
  const patterns = [
    // [centerX, centerY, sizeY]
    [0, 235, 235], [300, 235, 235], [150, 117.5, 235],
    [0, 252, 252], [300, 252, 252], [150, 126, 252],
    [0, 150, 150], [300, 150, 150], [150, 75, 150],
    [0, 253, 253], [300, 253, 253], [150, 126.5, 253],
    [0, 204, 204], [300, 204, 204], [150, 102, 204],
    [0, 134, 134], [300, 134, 134], [150, 67, 134],
    [0, 179, 179], [300, 179, 179], [150, 89.5, 179],
    [0, 299, 299], [300, 299, 299], [150, 149.5, 299],
    [0, 215, 215], [300, 215, 215], [150, 107.5, 215],
    [0, 281, 281], [300, 281, 281], [150, 140.5, 281],
    [0, 158, 158], [300, 158, 158], [150, 79, 158],
    [0, 210, 210], [300, 210, 210],
  ];

  const backgroundImage = patterns
    .map(([cx, cy], i) => {
      // Every 3rd pattern is the dot variant
      if (i % 3 === 2) {
        return `radial-gradient(1.5px 1.5px at ${cx}px ${cy}px, ${color} 100%, transparent 150%)`;
      }
      return `radial-gradient(4px 100px at ${cx}px ${cy}px, ${color}, transparent)`;
    })
    .join(", ");

  const backgroundSize = patterns.map(([_, __, sz]) => `300px ${sz}px`).join(", ");

  const startPositions =
    "0px 220px, 3px 220px, 151.5px 337.5px, 25px 24px, 28px 24px, 176.5px 150px, 50px 16px, 53px 16px, 201.5px 91px, 75px 224px, 78px 224px, 226.5px 230.5px, 100px 19px, 103px 19px, 251.5px 121px, 125px 120px, 128px 120px, 276.5px 187px, 150px 31px, 153px 31px, 301.5px 120.5px, 175px 235px, 178px 235px, 326.5px 384.5px, 200px 121px, 203px 121px, 351.5px 228.5px, 225px 224px, 228px 224px, 376.5px 364.5px, 250px 26px, 253px 26px, 401.5px 105px, 275px 75px, 278px 75px, 426.5px 180px";
  const endPositions =
    "0px 6800px, 3px 6800px, 151.5px 6917.5px, 25px 13632px, 28px 13632px, 176.5px 13758px, 50px 5416px, 53px 5416px, 201.5px 5491px, 75px 17175px, 78px 17175px, 226.5px 17301.5px, 100px 5119px, 103px 5119px, 251.5px 5221px, 125px 8428px, 128px 8428px, 276.5px 8495px, 150px 9876px, 153px 9876px, 301.5px 9965.5px, 175px 13391px, 178px 13391px, 326.5px 13540.5px, 200px 14741px, 203px 14741px, 351.5px 14848.5px, 225px 18770px, 228px 18770px, 376.5px 18910.5px, 250px 5082px, 253px 5082px, 401.5px 5161px, 275px 6375px, 278px 6375px, 426.5px 6480px";

  // Inject the keyframes once
  React.useEffect(() => {
    if (document.getElementById("__falling-pattern-keyframes")) return;
    const styleEl = document.createElement("style");
    styleEl.id = "__falling-pattern-keyframes";
    styleEl.textContent = `
      @keyframes fpFall {
        from { background-position: ${startPositions}; }
        to   { background-position: ${endPositions}; }
      }
    `;
    document.head.appendChild(styleEl);
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", ...style }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor,
          backgroundImage,
          backgroundSize,
          animation: `fpFall ${duration}s linear infinite`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backdropFilter: `blur(${blurIntensity})`,
          WebkitBackdropFilter: `blur(${blurIntensity})`,
          backgroundImage: `radial-gradient(circle at 50% 50%, transparent 0, transparent 2px, ${backgroundColor} 2px)`,
          backgroundSize: `${8 * density}px ${8 * density}px`,
        }}
      />
    </div>
  );
};

window.FallingPattern = FallingPattern;
