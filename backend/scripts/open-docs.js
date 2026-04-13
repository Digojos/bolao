const docsUrl = "http://localhost:3333/docs";

import("open")
  .then(({ default: open }) => open(docsUrl))
  .catch((error) => {
    console.error("Failed to open docs URL:", error);
    process.exit(1);
  });
