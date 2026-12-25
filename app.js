import * as THREE from "three";

    const video = document.getElementById("camera");
    const canvas = document.getElementById("scene");
    const statusEl = document.getElementById("status");
    const hintEl = document.getElementById("hint");
    const permission = document.getElementById("permission");
    const enterButton = document.getElementById("enterButton");
    const startButton = document.getElementById("startButton");
    const resetButton = document.getElementById("resetButton");

    const scene = new THREE.Scene();
    const camera3D = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    camera3D.position.set(0, 0.15, 10.5);
    camera3D.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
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

    addBoxPart(boxRoot, [4.9, .22, 1.65], [0, -1.05, 0], darkPurple);
    addBoxPart(boxRoot, [.2, 2.45, 1.65], [-2.35, .18, 0], darkPurple);
    addBoxPart(boxRoot, [.2, 2.45, 1.65], [2.35, .18, 0], darkPurple);
    addBoxPart(boxRoot, [4.6, 2.35, .18], [0, .15, -.72], darkPurple);
    addBoxPart(boxRoot, [4.5, .48, .18], [0, -.78, .72], darkPurple);
    addBoxPart(boxRoot, [4.45, .08, 1.4], [0, -.88, 0], innerPurple);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.35, -.72);
    boxRoot.add(lidPivot);
    addBoxPart(lidPivot, [5.05, .2, 1.72], [0, .08, .82], darkPurple);
    addBoxPart(lidPivot, [4.82, .045, 1.5], [0, -.035, .82], gold);
    const lidGem = new THREE.Mesh(new THREE.OctahedronGeometry(.34, 1), new THREE.MeshStandardMaterial({ color: 0xff83c7, emissive: 0x8e2865, emissiveIntensity: .35, metalness: .5, roughness: .2 }));
    lidGem.position.set(0, .23, .82);
    lidPivot.add(lidGem);

    for (let x of [-2.38, 2.38]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 2.5, 12), trim);
      post.position.set(x, .12, .02);
      boxRoot.add(post);
    }

    const names = ["Ladybug", "Black Cat", "Fox", "Turtle", "Bee", "Peacock", "Mouse"];
    const colors = [0xff3d55, 0x272735, 0xff8b32, 0x36c98b, 0xffd83d, 0x398be8, 0xb98be8];
    const gems = [];
    const gemGeometry = new THREE.IcosahedronGeometry(.31, 1);

    names.forEach((name, index) => {
      const material = new THREE.MeshPhysicalMaterial({
        color: colors[index], metalness: .28, roughness: .16, clearcoat: 1, clearcoatRoughness: .08,
        emissive: colors[index], emissiveIntensity: .08
      });
      const mesh = new THREE.Mesh(gemGeometry, material);
      const home = new THREE.Vector3((index - 3) * .78, -2.35, .65);
      mesh.position.copy(home);
      mesh.userData = { name, home: home.clone(), stored: false, index };
      mesh.castShadow = true;
      scene.add(mesh);
      gems.push(mesh);
    });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, .025, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffd6f1, transparent: true, opacity: .55 }));
    ring.position.set(0, .08, .88);
    boxRoot.add(ring);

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
        const hits = raycaster.intersectObjects(gems, false);
        if (hits.length) {
          selectedGem = hits[0].object;
          selectedGem.scale.setScalar(1.2);
          setStatus("Moving: " + selectedGem.userData.name);
        }
      }

      if (isPinching && selectedGem && worldPoint) {
        selectedGem.position.set(worldPoint.x, worldPoint.y, .72);
      }

      if (!isPinching && pinching && selectedGem) {
        selectedGem.scale.setScalar(1);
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
        const { FilesetResolver, HandLandmarker } = await import(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/vision_bundle.mjs"
        );

        setStatus("Hand-tracking library loaded. Preparing runtime...");
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
        );
        setStatus("Hand-tracking engine loaded. Loading hand model...");
        const handOptions = {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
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

    function animate() {
      requestAnimationFrame(animate);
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

    resetButton.addEventListener("click", resetGame);
    window.addEventListener("resize", resize);
    animate();
