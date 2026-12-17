const steps = [
  [
    "Pack your kit",
    "Check off the four supplies in the PHP example. Before building, install the oc CLI and sign in to a sandbox project.",
  ],
  [
    "Assemble the image",
    "The PHP builder copies the source into the image. Its assemble script can install Composer dependencies. This example needs only index.php.",
    "oc new-app php:8.3~https://github.com/mangeshraut712/openshift-s2i-workshop.git",
  ],
  [
    "Watch the build",
    "Read the build log and wait for the application pod to show 1/1 Running. The image starts Apache with the PHP runtime.",
    "oc get builds\noc logs -f buildconfig/openshift-s2i-workshop\noc get pods",
  ],
  [
    "Open the route",
    "This command creates a public route to the sample service. Use it only in a workshop project intended for public access. The resulting page lists your supplies.",
    "oc expose service/openshift-s2i-workshop\noc get route openshift-s2i-workshop",
  ],
];
const packed = new Set(),
  box = document.querySelector("#step");
function show(i) {
  const [title, text, command] = steps[i];
  document.querySelector("h2").textContent = title;
  document.querySelector("#intro").textContent = text;
  document
    .querySelectorAll("button")
    .forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
  box.replaceChildren();
  if (command) {
    const code = document.createElement("pre");
    code.textContent = command;
    box.append(code);
    return;
  }
  const output = document.createElement("output"),
    update = () => (output.textContent = packed.size + " / 4 packed");
  for (const item of ["Laptop", "Notebook", "Charger", "USB adapter"]) {
    const label = document.createElement("label"),
      input = document.createElement("input");
    input.type = "checkbox";
    input.checked = packed.has(item);
    input.onchange = () => {
      if (input.checked) packed.add(item);
      else packed.delete(item);
      update();
    };
    label.append(input, item);
    box.append(label);
  }
  box.append(output);
  update();
}
document
  .querySelectorAll("button")
  .forEach((b, i) => (b.onclick = () => show(i)));
show(0);
