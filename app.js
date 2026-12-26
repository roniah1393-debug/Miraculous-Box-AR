import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

    const video = document.getElementById("camera");
    const canvas = document.getElementById("scene");
    const statusEl = document.getElementById("status");
    const hintEl = document.getElementById("hint");
    const permission = document.getElementById("permission");
    const enterButton = document.getElementById("enterButton");
    const startButton = document.getElementById("startButton");
    const resetButton = document.getElementById("resetButton");
    const arButton = document.getElementById("arButton");

    const scene = new THREE.Scene();
    const camera3D = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    camera3D.position.set(0, 0.15, 10.5);
    camera3D.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local");
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    scene.add(new THREE.AmbientLight(0xffffff, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-4, 7, 8);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xb99aff, 25, 20);
    rimLight.position.set(4, 2, -2);
    scene.add(rimLight);

    const boxRoot = new THREE.Group();
    scene.add(boxRoot);
    const shellRoot = new THREE.Group();
    boxRoot.add(shellRoot);

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(.09, .12, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff9bd0, side: THREE.DoubleSide })
    );
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);
    let xrSession = null;
    let arStarting = false;
    let hitTestSource = null;
    let arPlaced = false;

    const gold = new THREE.MeshStandardMaterial({ color: 0xe9b95c, metalness: .72, roughness: .25 });
    const darkPurple = new THREE.MeshStandardMaterial({ color: 0x39245f, metalness: .35, roughness: .32 });
    const innerPurple = new THREE.MeshStandardMaterial({ color: 0x8061a9, metalness: .25, roughness: .38 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xffd98b, metalness: .8, roughness: .2 });

    function addBoxPart(parent, size, position, material, bevel = false) {
      const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(position[0], position[1], position[2]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    addBoxPart(shellRoot, [4.9, .22, 1.65], [0, -1.05, 0], darkPurple);
    addBoxPart(shellRoot, [.2, 2.45, 1.65], [-2.35, .18, 0], darkPurple);
    addBoxPart(shellRoot, [.2, 2.45, 1.65], [2.35, .18, 0], darkPurple);
    addBoxPart(shellRoot, [4.6, 2.35, .18], [0, .15, -.72], darkPurple);
    addBoxPart(shellRoot, [4.5, .48, .18], [0, -.78, .72], darkPurple);
    addBoxPart(shellRoot, [4.45, .08, 1.4], [0, -.88, 0], innerPurple);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.35, -.72);
    shellRoot.add(lidPivot);
    addBoxPart(lidPivot, [5.05, .2, 1.72], [0, .08, .82], darkPurple);
    addBoxPart(lidPivot, [4.82, .045, 1.5], [0, -.035, .82], gold);
    const lidGem = new THREE.Mesh(new THREE.OctahedronGeometry(.34, 1), new THREE.MeshStandardMaterial({ color: 0xff83c7, emissive: 0x8e2865, emissiveIntensity: .35, metalness: .5, roughness: .2 }));
    lidGem.position.set(0, .23, .82);
    lidPivot.add(lidGem);

    for (let x of [-2.38, 2.38]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 2.5, 12), trim);
      post.position.set(x, .12, .02);
      shellRoot.add(post);
    }

    // Classic Chinese Miracle Box collection (seasons 1–5).
    // Each Miraculous is built as its own small jewelry model with a distinct silhouette.
    const miraculous = [
      { name:"Ladybug", color:0xe51e36, kind:"earrings", shape:"spots" },
      { name:"Black Cat", color:0x24232d, kind:"ring", shape:"paws" },
      { name:"Butterfly", color:0x8e55d8, kind:"brooch", shape:"wings" },
      { name:"Peacock", color:0x168ac0, kind:"hairclip", shape:"feathers" },
      { name:"Fox", color:0xf07825, kind:"necklace", shape:"tail" },
      { name:"Turtle", color:0x27a66a, kind:"bracelet", shape:"shell" },
      { name:"Bee", color:0xf2c51c, kind:"hairpin", shape:"stripes" },
      { name:"Mouse", color:0x9b75bf, kind:"pendant", shape:"ears" },
      { name:"Ox", color:0x9b2530, kind:"nose-ring", shape:"horns" },
      { name:"Tiger", color:0xe87824, kind:"bracelet", shape:"stripes" },
      { name:"Rabbit", color:0x62a9db, kind:"hairband", shape:"ears" },
      { name:"Dragon", color:0x35a6a0, kind:"pendant", shape:"scales" },
      { name:"Snake", color:0x54a84a, kind:"ring", shape:"coil" },
      { name:"Horse", color:0x8a624c, kind:"horseshoe", shape:"shoe" },
      { name:"Goat", color:0xd8d1c5, kind:"hairclip", shape:"horns" },
      { name:"Monkey", color:0xb97838, kind:"circlet", shape:"cloud" },
      { name:"Rooster", color:0xd94b4b, kind:"comb", shape:"crest" },
      { name:"Dog", color:0x8a5a35, kind:"collar", shape:"bone" },
      { name:"Pig", color:0xf19bb8, kind:"anklet", shape:"snout" }
    ];
    const gems = [];
    const metalGold = new THREE.MeshStandardMaterial({ color:0xe8c36c, metalness:.86, roughness:.2 });
    const darkMetal = new THREE.MeshStandardMaterial({ color:0x28243a, metalness:.72, roughness:.24 });
    const accentWhite = new THREE.MeshPhysicalMaterial({ color:0xfff4e4, metalness:.25, roughness:.16, clearcoat:1 });
    const gemMaterials = miraculous.map(item => new THREE.MeshPhysicalMaterial({
      color:item.color, metalness:.3, roughness:.13, clearcoat:1, clearcoatRoughness:.06,
      emissive:item.color, emissiveIntensity:.055
    }));

    function addOrnament(parent, geometry, material, x=0, y=0, z=0, sx=1, sy=1, sz=1) {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(x,y,z);
      part.scale.set(sx,sy,sz);
      part.castShadow = true;
      parent.add(part);
      return part;
    }
    function makeMiraculous(item, index) {
      const root = new THREE.Group();
      root.userData = { name:item.name, stored:false, index };
      const jewel = gemMaterials[index];
      const goldRing = () => addOrnament(root,new THREE.TorusGeometry(.205,.035,10,48),metalGold,0,0,0);
      const tiny = (x,y,s=.055) => addOrnament(root,new THREE.SphereGeometry(s,14,10),accentWhite,x,y,.13);
      // Different silhouettes echo the jewelry forms shown in the classic series.
      if (["ring","coil","nose-ring"].includes(item.kind)) {
        addOrnament(root,new THREE.TorusGeometry(.19,.045,12,48),metalGold,0,-.04,0,1,1,.72);
      } else if (["bracelet","anklet","collar"].includes(item.kind)) {
        addOrnament(root,new THREE.TorusGeometry(.23,.045,12,48),metalGold,0,0,0,1.12,.78,.7);
      } else if (item.kind==="horseshoe") {
        const shoe = new THREE.TorusGeometry(.22,.055,12,48,Math.PI*1.55);
        addOrnament(root,shoe,metalGold,0,0,0);
        tiny(-.2,.19,.035); tiny(.2,.19,.035);
      } else if (item.kind==="earrings") {
        addOrnament(root,new THREE.TorusGeometry(.13,.027,10,32),metalGold,-.12,.02,0);
        addOrnament(root,new THREE.TorusGeometry(.13,.027,10,32),metalGold,.12,.02,0);
        addOrnament(root,new THREE.SphereGeometry(.09,18,14),jewel,-.12,-.16,.03);
        addOrnament(root,new THREE.SphereGeometry(.09,18,14),jewel,.12,-.16,.03);
      } else if (item.kind==="brooch") {
        goldRing();
        addOrnament(root,new THREE.SphereGeometry(.13,20,16),jewel,0,0,.06,1,1,.5);
        for(let side of [-1,1]) {
          addOrnament(root,new THREE.SphereGeometry(.13,16,12),jewel,side*.19,.12,0,1.25,.7,.35);
          addOrnament(root,new THREE.SphereGeometry(.12,16,12),jewel,side*.19,-.12,0,1.15,.7,.35);
        }
      } else if (item.kind==="hairclip" || item.kind==="hairpin" || item.kind==="comb" || item.kind==="hairband") {
        addOrnament(root,new THREE.BoxGeometry(.46,.065,.09),metalGold,0,-.13,0);
        if(item.shape==="ears") {
          addOrnament(root,new THREE.ConeGeometry(.095,.36,20),jewel,-.13,.13,0,1,1.25,1);
          addOrnament(root,new THREE.ConeGeometry(.095,.36,20),jewel,.13,.13,0,1,1.25,1);
        } else if(item.shape==="feathers" || item.shape==="crest") {
          for(let k=0;k<5;k++) addOrnament(root,new THREE.SphereGeometry(.075,16,12),jewel,(k-2)*.105,.12+Math.sin(k/4*Math.PI)*.11,.02,.65,1.8,.5);
        } else {
          for(let k=0;k<3;k++) addOrnament(root,new THREE.BoxGeometry(.07,.24,.06),jewel,(k-1)*.14,.06,0,1,1,1);
        }
      } else if (item.kind==="necklace" || item.kind==="pendant") {
        addOrnament(root,new THREE.TorusGeometry(.24,.025,8,48,Math.PI),metalGold,0,.1,0,1,1,.75);
        addOrnament(root,new THREE.OctahedronGeometry(.17,1),jewel,0,-.13,.08);
      } else if (item.kind==="circlet") {
        addOrnament(root,new THREE.TorusGeometry(.22,.04,10,40,Math.PI*1.35),metalGold,0,0,0);
        addOrnament(root,new THREE.SphereGeometry(.13,18,14),jewel,0,.18,.04);
      } else {
        goldRing();
      }
      // Signature motif at the center, with tiny raised details.
      if(item.shape==="spots") {
        addOrnament(root,new THREE.SphereGeometry(.19,24,18),jewel,0,0,.1,1,1,.42);
        for(const [x,y] of [[-.09,.07],[.09,.07],[-.09,-.07],[.09,-.07],[0,0]]) tiny(x,y,.035);
      } else if(item.shape==="paws") {
        addOrnament(root,new THREE.SphereGeometry(.1,16,12),jewel,0,-.04,.15,1.15,.8,.55);
        for(let x of [-.12,-.04,.04,.12]) addOrnament(root,new THREE.SphereGeometry(.045,12,10),jewel,x,.09,.13);
      } else if(item.shape==="shell") {
        addOrnament(root,new THREE.SphereGeometry(.19,20,16),jewel,0,0,.08,1,1,.45);
        for(let a=0;a<6;a++) { const t=a*Math.PI/3; addOrnament(root,new THREE.BoxGeometry(.025,.25,.025),metalGold,Math.cos(t)*.08,Math.sin(t)*.08,.18,1,1,1); }
      } else if(item.shape==="tail" || item.shape==="coil") {
        for(let k=0;k<4;k++) addOrnament(root,new THREE.SphereGeometry(.065,14,10),jewel,(k-1.5)*.09,Math.sin(k*.8)*.1,.13,1.2,.8,.55);
      } else if(item.shape==="horns") {
        addOrnament(root,new THREE.ConeGeometry(.09,.27,18),jewel,-.14,.12,.05);
        addOrnament(root,new THREE.ConeGeometry(.09,.27,18),jewel,.14,.12,.05);
      } else if(item.shape==="wings") {
        addOrnament(root,new THREE.SphereGeometry(.11,16,12),jewel,0,0,.16,.7,1.2,.5);
      } else if(item.shape==="stripes") {
        for(let k=-1;k<=1;k++) addOrnament(root,new THREE.BoxGeometry(.055,.28,.05),metalGold,k*.11,0,.16,1,1,1);
      } else if(item.shape==="scales") {
        for(let k=0;k<3;k++) addOrnament(root,new THREE.SphereGeometry(.055,12,10),accentWhite,(k-1)*.1,.02,.16);
      } else if(item.shape==="shoe") {
        addOrnament(root,new THREE.SphereGeometry(.13,16,12),jewel,0,-.02,.08,1.3,.55,.5);
      } else if(item.shape==="cloud") {
        for(let k=0;k<3;k++) addOrnament(root,new THREE.SphereGeometry(.09,14,12),jewel,(k-1)*.11,0,.15);
      } else if(item.shape==="crest") {
        for(let k=0;k<3;k++) addOrnament(root,new THREE.ConeGeometry(.065,.19,16),jewel,(k-1)*.12,.13,.1);
      } else if(item.shape==="bone") {
        addOrnament(root,new THREE.CylinderGeometry(.055,.055,.23,14),jewel,0,0,.13,1,1,1);
        for(let x of [-.12,.12]) for(let y of [-.06,.06]) addOrnament(root,new THREE.SphereGeometry(.07,12,10),jewel,x,y,.13);
      } else if(item.shape==="snout") {
        addOrnament(root,new THREE.SphereGeometry(.15,18,14),jewel,0,0,.12,1.1,.75,.5);
        tiny(-.055,.02,.025); tiny(.055,.02,.025);
      } else if(item.shape==="feathers") {
        for(let k=0;k<3;k++) tiny((k-1)*.1,-.03,.025);
      } else if(item.shape==="ears") {
        tiny(-.12,-.12,.035); tiny(.12,-.12,.035);
      }
      root.traverse(part => { if(part.isMesh) part.userData.rootGroup=root; });
      const col=index%5, row=Math.floor(index/5);
      const home=new THREE.Vector3((col-2)*.68,-.66,(row-1.5)*.30);
      root.position.copy(home);
      root.scale.setScalar(.78);
      root.userData.home=home.clone();
      boxRoot.add(root);
      gems.push(root);
    }
    miraculous.forEach(makeMiraculous);

    // Load the supplied classic Miracle Box model from the ZIP-backed Worker route.
    const modelLoader = new GLTFLoader();
    let miracleBoxModel = null;
    modelLoader.load(
      "/model-assets/scene.gltf",
      (gltf) => {
        miracleBoxModel = gltf.scene;
        miracleBoxModel.position.set(0, -1.0, 0);
        miracleBoxModel.scale.setScalar(1.15);
        const modelPartNames = [];
        const movablePartNames = [];
        miracleBoxModel.traverse((part) => {
          if (part.isMesh) {
            part.castShadow = true;
            part.receiveShadow = true;
          }
          if (part.name) {
            modelPartNames.push(part.name);
            if (/(lid|cover|top|door|drawer|tray|front|panel)/i.test(part.name)) {
              movablePartNames.push(part.name);
            }
          }
        });
        boxRoot.add(miracleBoxModel);
        shellRoot.visible = false;
        console.info("Miracle Box model hierarchy:", modelPartNames);
        console.info("Potential movable model parts:", movablePartNames);
        if (movablePartNames.length) {
          setStatus("Model loaded. Movable parts detected: " + movablePartNames.join(", "));
          hintEl.textContent = "Detected parts: " + movablePartNames.join(", ") + ". Testing their movement next.";
        } else {
          setStatus("Model loaded, but it has no clearly named lid or drawer parts. The model needs articulated parts before they can physically open.");
          hintEl.textContent = "The current 3D model appears to be a static object. We are identifying its mesh structure before adding real moving drawers and a lid.";
        }
      },
      undefined,
      (error) => {
        console.error("Miracle Box model could not be loaded:", error);
        setStatus("3D model could not load. Showing the built-in box instead.");
      }
    );

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, .025, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffd6f1, transparent: true, opacity: .55 }));
    ring.position.set(0, .08, .88);
    shellRoot.add(ring);

    let handLandmarker = null;
    let stream = null;
    let tracking = false;
    let boxOpen = false;
    let selectedGem = null;
    let pinching = false;
    let lastOpenGesture = 0;
    let lastClosedGesture = 0;
    let lastVideoTime = -1;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -.65);
    const dragPoint = new THREE.Vector3();

    function setStatus(message) {
      statusEl.textContent = message;
    }

    async function enterAR() {
      if (arStarting || xrSession || renderer.xr.isPresenting) return;
      if (!navigator.xr) {
        setStatus("Immersive AR is not available in this browser. Try a supported AR browser on an ARCore-compatible Android device.");
        return;
      }
      arStarting = true;
      arButton.disabled = true;
      setStatus("Starting AR session...");
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
      }
      if (handLandmarker) {
        handLandmarker.close();
        handLandmarker = null;
      }
      tracking = false;
      video.pause();
      video.srcObject = null;
      try {
        const supported = await navigator.xr.isSessionSupported("immersive-ar");
        if (!supported) throw new Error("This device or browser does not support immersive AR.");
        xrSession = await navigator.xr.requestSession("immersive-ar", {
          requiredFeatures: ["hit-test"],
          optionalFeatures: ["dom-overlay"],
          domOverlay: { root: document.body }
        });
        await renderer.xr.setSession(xrSession);
        const viewerSpace = await xrSession.requestReferenceSpace("viewer");
        hitTestSource = await xrSession.requestHitTestSource({ space: viewerSpace });
        boxRoot.visible = false;
        reticle.visible = false;
        arPlaced = false;
        video.style.display = "none";
        permission.classList.add("hidden");
        setStatus("Move your phone slowly to find a flat surface. Tap the surface marker to place the box.");
        xrSession.addEventListener("select", (event) => {
          const referenceSpace = renderer.xr.getReferenceSpace();

          if (!arPlaced) {
            if (!reticle.visible) return;
            reticle.matrix.decompose(boxRoot.position, boxRoot.quaternion, boxRoot.scale);
            boxRoot.position.y += .14;
            boxRoot.scale.setScalar(.13);
            boxRoot.visible = true;
            arPlaced = true;
            reticle.visible = false;
            gems.forEach((gem, index) => {
              const col = index % 5;
              const row = Math.floor(index / 5);
              const home = new THREE.Vector3((col - 2) * .68, -.66, (row - 1.5) * .30);
              gem.userData.home.copy(home);
              gem.position.copy(home);
              gem.userData.stored = false;
            });
            setStatus("The Miraculous Box is anchored. Tap the box to open or close it.");
            hintEl.textContent = "Tap the box to open it. Tap a jewel to pick it up, then tap inside the open box to place it.";
            return;
          }

          const pose = event.frame.getPose(event.inputSource.targetRaySpace, referenceSpace);
          if (!pose) return;

          const origin = new THREE.Vector3().fromArray(pose.transform.position);
          const rotation = new THREE.Quaternion().fromArray(pose.transform.orientation);
          const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(rotation).normalize();
          raycaster.set(origin, direction);

          if (selectedGem) {
            if (boxOpen) {
              const slot = gems.filter(g => g !== selectedGem && g.userData.stored).length;
              selectedGem.position.set(-1.45 + (slot % 5) * .72, -.42 + Math.floor(slot / 5) * .58, .48);
              selectedGem.userData.stored = true;
              setStatus(selectedGem.userData.name + " placed in the Miraculous Box!");
            } else {
              selectedGem.position.copy(selectedGem.userData.home);
              selectedGem.userData.stored = false;
              setStatus("Open the box first. The jewel was returned.");
            }
            selectedGem.scale.setScalar(.78);
            selectedGem = null;
            return;
          }

          const hits = raycaster.intersectObjects(gems, true);
          if (hits.length) {
            const root = hits[0].object.userData.rootGroup || hits[0].object;
            if (root.userData && root.userData.name) {
              selectedGem = root;
              selectedGem.userData.stored = false;
              selectedGem.scale.setScalar(.94);
              setStatus("Picked up " + selectedGem.userData.name + ". Tap the box to place it.");
              return;
            }
          }

          setBoxOpen(!boxOpen);
          setStatus(boxOpen ? "The Miraculous Box is open." : "The Miraculous Box is closed.");
        });
        xrSession.addEventListener("end", () => {
          xrSession = null;
          arStarting = false;
          hitTestSource = null;
          reticle.visible = false;
          video.style.display = "";
          boxRoot.visible = true;
          boxRoot.scale.setScalar(1);
          boxRoot.position.set(0, 0, 0);
          boxRoot.rotation.set(0, 0, 0);
          gems.forEach((gem, index) => {
            const col = index % 7;
            const row = Math.floor(index / 7);
            const home = new THREE.Vector3((col - 3) * .68, -1.92 - row * .62, .68);
            gem.userData.home.copy(home);
            gem.position.copy(home);
            gem.scale.setScalar(.78);
            gem.userData.stored = false;
          });
          lidPivot.rotation.x = 0;
          setBoxOpen(false);
          camera3D.position.set(0, .15, 10.5);
          camera3D.lookAt(0, 0, 0);
          arButton.disabled = false;
          enterButton.disabled = false;
          startButton.disabled = false;
          startButton.textContent = "Start Camera";
          permission.classList.remove("hidden");
          setStatus("AR session ended. You can enter AR again or enable hand tracking.");
        });
        arStarting = false;
        arButton.textContent = "AR Active";
        setStatus("Point your camera at a table or floor and move slowly until the pink marker appears.");
      } catch (error) {
        console.error("AR startup failed:", error);
        arStarting = false;
        if (xrSession) {
          const failedSession = xrSession;
          xrSession = null;
          try { await failedSession.end(); } catch (endError) { console.warn("Could not close failed AR session:", endError); }
        }
        setStatus("AR unavailable: " + (error?.message || String(error)));
        arButton.disabled = false;
        enterButton.disabled = false;
        startButton.disabled = false;
        startButton.textContent = "Start Camera";
        permission.classList.remove("hidden");
      }
    }

    function setBoxOpen(open) {
      boxOpen = open;
      hintEl.textContent = open
        ? "Pinch a jewel to pick it up, then move it into the open box."
        : "Open your palm to open the box. Pinch a jewel to pick it up.";
    }

    function resetGame() {
      selectedGem = null;
      pinching = false;
      gems.forEach(gem => {
        gem.position.copy(gem.userData.home);
        gem.userData.stored = false;
        gem.rotation.set(0, 0, 0);
      });
      lidPivot.rotation.x = 0;
      setBoxOpen(false);
      setStatus(tracking ? "Hand tracking is ready." : "Camera is not active.");
    }

    function screenToWorld(x, y, targetZ = .65) {
      pointer.set(x * 2 - 1, y * -2 + 1);
      raycaster.setFromCamera(pointer, camera3D);
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -targetZ);
      return raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    }

    function fingerIsUp(hand, tip, pip) {
      return hand[tip].y < hand[pip].y - .025;
    }

    function processHand(hand) {
      const indexUp = fingerIsUp(hand, 8, 6);
      const middleUp = fingerIsUp(hand, 12, 10);
      const ringUp = fingerIsUp(hand, 16, 14);
      const pinkyUp = fingerIsUp(hand, 20, 18);
      const extendedCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;
      const palmOpen = extendedCount >= 3;
      const fist = extendedCount === 0;
      const now = performance.now();

      if (palmOpen && !boxOpen && now - lastOpenGesture > 1100) {
        setBoxOpen(true);
        lastOpenGesture = now;
        setStatus("The Miraculous Box is open!");
      } else if (fist && boxOpen && !selectedGem && now - lastClosedGesture > 1100) {
        setBoxOpen(false);
        lastClosedGesture = now;
        setStatus("The Miraculous Box is closed.");
      }

      const thumb = hand[4];
      const index = hand[8];
      const pinchDistance = Math.hypot(thumb.x - index.x, thumb.y - index.y);
      const isPinching = pinchDistance < .055;
      const worldPoint = screenToWorld(1 - (thumb.x + index.x) / 2, (thumb.y + index.y) / 2);

      if (isPinching && !pinching && worldPoint) {
        raycaster.setFromCamera(pointer.set(1 - (thumb.x + index.x), 1 - (thumb.y + index.y)), camera3D);
        const hits = raycaster.intersectObjects(gems, true);
        if (hits.length) {
          selectedGem = hits[0].object.userData.rootGroup || hits[0].object;
          selectedGem.scale.setScalar(.94);
          setStatus("Moving: " + selectedGem.userData.name);
        }
      }

      if (isPinching && selectedGem && worldPoint) {
        selectedGem.position.set(worldPoint.x, worldPoint.y, .72);
      }

      if (!isPinching && pinching && selectedGem) {
        selectedGem.scale.setScalar(.78);
        const insideBox = boxOpen && Math.abs(selectedGem.position.x) < 1.95 && selectedGem.position.y > -1.0 && selectedGem.position.y < 1.0;
        if (insideBox) {
          const slot = gems.filter(g => g !== selectedGem && g.userData.stored).length;
          selectedGem.position.set(-1.45 + (slot % 5) * .72, -.42 + Math.floor(slot / 5) * .58, .48);
          selectedGem.userData.stored = true;
          setStatus(selectedGem.userData.name + " Miraculous placed in the box!");
        } else {
          selectedGem.position.copy(selectedGem.userData.home);
          selectedGem.userData.stored = false;
          setStatus("Jewel returned to its starting place.");
        }
        selectedGem = null;
      }
      pinching = isPinching;
    }

    export async function startCamera() {
      if (tracking) return;
      enterButton.disabled = true;
      startButton.disabled = true;
      setStatus("Requesting camera permission...");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        video.srcObject = stream;
        await video.play();
        setStatus("Camera connected. Downloading hand-tracking library...");
        setStatus("Loading hand-tracking library through the game server...");
        const { FilesetResolver, HandLandmarker } = await import("/mediapipe/vision_bundle.mjs");

        setStatus("Hand-tracking library loaded. Preparing runtime...");
        setStatus("Loading hand-tracking runtime...");
        const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
        setStatus("Hand-tracking engine loaded. Loading hand model...");
        const handOptions = {
          baseOptions: {
            modelAssetPath: "/models/hand_landmarker.task"
          },
          runningMode: "VIDEO",
          numHands: 1
        };

        try {
          handLandmarker = await HandLandmarker.createFromOptions(vision, {
            ...handOptions,
            baseOptions: { ...handOptions.baseOptions, delegate: "GPU" }
          });
        } catch (gpuError) {
          console.warn("GPU initialization failed; switching to CPU.", gpuError);
          handLandmarker = await HandLandmarker.createFromOptions(vision, {
            ...handOptions,
            baseOptions: { ...handOptions.baseOptions, delegate: "CPU" }
          });
        }

        setStatus("Hand model ready. Starting tracking...");
        tracking = true;
        permission.classList.add("hidden");
        setStatus("Hand tracking is ready. Show your hand to the camera.");
        startButton.textContent = "Camera Active";
        startButton.disabled = true;
        detectHands();
      } catch (error) {
        console.error(error);
        setStatus("Startup failed: " + (error?.message || String(error)));
        permission.classList.remove("hidden");
        enterButton.disabled = false;
        startButton.disabled = false;
      }
    }

    function detectHands() {
      if (!tracking || !handLandmarker) return;
      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const result = handLandmarker.detectForVideo(video, performance.now());
        if (result.landmarks && result.landmarks.length) {
          processHand(result.landmarks[0]);
        }
      }
      requestAnimationFrame(detectHands);
    }

    function animate(_time, frame) {
      if (frame && xrSession && hitTestSource && !arPlaced) {
        const results = frame.getHitTestResults(hitTestSource);
        if (results.length) {
          const pose = results[0].getPose(renderer.xr.getReferenceSpace());
          reticle.matrix.fromArray(pose.transform.matrix);
          reticle.visible = true;
        } else {
          reticle.visible = false;
        }
      }
      const target = boxOpen ? -1.35 : 0;
      lidPivot.rotation.x += (target - lidPivot.rotation.x) * .09;
      gems.forEach((gem, index) => {
        if (gem !== selectedGem && !gem.userData.stored) {
          gem.rotation.y += .008 + index * .0005;
          gem.rotation.x += .003;
        }
      });
      ring.rotation.z += .002;
      renderer.render(scene, camera3D);
    }

    function resize() {
      camera3D.aspect = window.innerWidth / window.innerHeight;
      camera3D.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }

    resetButton.addEventListener("click", () => {
      if (xrSession) {
        arPlaced = false;
        boxRoot.visible = false;
        reticle.visible = false;
        setStatus("Move your phone to find a flat surface, then tap the marker to place the box again.");
      } else {
        resetGame();
      }
    });
    arButton.addEventListener("click", enterAR);
    window.addEventListener("resize", resize);
    renderer.setAnimationLoop(animate);
