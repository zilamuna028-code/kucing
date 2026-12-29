import * as THREE from 'three';

function createHeartGeometry() {
  const shape = new THREE.Shape();
  const x = 0;
  const y = -0.3;
  shape.moveTo(x, y + 0.1);
  shape.bezierCurveTo(x, y + 0.1, x - 0.08, y - 0.05, x - 0.3, y - 0.05);
  shape.bezierCurveTo(x - 0.6, y - 0.05, x - 0.6, y + 0.35, x - 0.6, y + 0.35);
  shape.bezierCurveTo(x - 0.6, y + 0.58, x - 0.35, y + 0.82, x, y + 1.0);
  shape.bezierCurveTo(x + 0.35, y + 0.82, x + 0.6, y + 0.58, x + 0.6, y + 0.35);
  shape.bezierCurveTo(x + 0.6, y + 0.35, x + 0.6, y - 0.05, x + 0.3, y - 0.05);
  shape.bezierCurveTo(x + 0.08, y - 0.05, x, y + 0.1, x, y + 0.1);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.center();
  // Flip Y so tip points downward
  geo.rotateZ(Math.PI);
  return geo;
}

export function createSharedAssets(textures) {
  const buildingPalettes = [
    { base: '#f8b4a0', accent: '#f97316', lit: '#fef08a' },
    { base: '#93c5fd', accent: '#2563eb', lit: '#fde68a' },
    { base: '#fde68a', accent: '#d97706', lit: '#ffffff' },
    { base: '#c4b5fd', accent: '#7c3aed', lit: '#fef3c7' },
    { base: '#6ee7b7', accent: '#0d9488', lit: '#fef08a' },
  ];

  const heartGeo = createHeartGeometry();
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.11, 20);
  coinGeo.rotateZ(Math.PI / 2);

  return {
    textures,
    buildingPalettes,
    geometries: {
      heart: heartGeo,
      coin: coinGeo,
      boxUnit: new THREE.BoxGeometry(1, 1, 1),
      wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16),
      shadow: new THREE.PlaneGeometry(1.5, 1.5),
    },
    materials: {
      coin: new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.72,
        roughness: 0.22,
        emissive: '#92400e',
        emissiveIntensity: 0.2,
      }),
      coinRim: new THREE.MeshStandardMaterial({
        color: '#fef08a',
        metalness: 0.8,
        roughness: 0.18,
      }),
      heart: new THREE.MeshStandardMaterial({
        color: '#fb7185',
        emissive: '#e11d48',
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.15,
      }),
      rice: new THREE.MeshStandardMaterial({
        color: '#fffdf7',
        roughness: 0.75,
        metalness: 0.02,
      }),
      nori: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.82,
        metalness: 0.05,
      }),
      crate: new THREE.MeshStandardMaterial({
        map: textures.crate,
        roughness: 0.78,
        metalness: 0.04,
      }),
      hazard: new THREE.MeshStandardMaterial({
        map: textures.hazard,
        roughness: 0.52,
        metalness: 0.15,
      }),
      metalDark: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.42,
        metalness: 0.55,
      }),
      rock: new THREE.MeshStandardMaterial({
        color: '#7c8a9e',
        roughness: 0.88,
        metalness: 0.04,
        flatShading: true,
      }),
      moss: new THREE.MeshStandardMaterial({
        color: '#4ade80',
        roughness: 0.85,
      }),
      tire: new THREE.MeshStandardMaterial({
        color: '#1f2937',
        roughness: 0.88,
        metalness: 0.08,
      }),
      hubcap: new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.28,
        metalness: 0.75,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        roughness: 0.12,
        metalness: 0.6,
      }),
      giftBox: new THREE.MeshStandardMaterial({
        color: '#fef08a',
        roughness: 0.35,
        metalness: 0.15,
        emissive: '#f59e0b',
        emissiveIntensity: 0.18,
      }),
      giftRibbon: new THREE.MeshStandardMaterial({
        color: '#fb7185',
        roughness: 0.35,
        metalness: 0.2,
      }),
      shadow: new THREE.MeshBasicMaterial({
        map: textures.shadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    },
  };
}

export function buildCatModel(catTextures, shadowMat, catConfig = null) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primary = catConfig?.primaryColor || '#ff923b';
  const bellyHex = catConfig?.bellyColor || '#fff1dc';
  const innerEarHex = catConfig?.innerEarColor || '#fda4af';
  const collarHex = catConfig?.collarColor || '#14b8a6';
  const scarfHex = catConfig?.scarfColor || collarHex;
  const backpackHex = catConfig?.backpackColor || '#fb7185';
  const bellHex = catConfig?.bellColor || '#facc15';
  const costume = catConfig?.costume || 'none';

  const furMat = new THREE.MeshStandardMaterial({
    map: catTextures.fur,
    roughness: 0.72,
    metalness: 0.04,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: bellyHex,
    roughness: 0.78,
  });
  const bodySolid = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: 0.72,
    metalness: 0.04,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: innerEarHex,
    roughness: 0.7,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: collarHex,
    roughness: 0.42,
    metalness: 0.16,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: scarfHex,
    roughness: 0.48,
    metalness: 0.12,
  });
  const bellMat = new THREE.MeshStandardMaterial({
    color: bellHex,
    roughness: 0.2,
    metalness: 0.85,
  });

  // Ground shadow blob
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Torso (slightly upright cartoon runner posture)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.42, 10, 18), furMat);
  torso.position.set(0, 0.74, 0);
  torso.rotation.x = 0.18;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Cream/contrast belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), creamMat);
  belly.scale.set(0.9, 1.18, 0.55);
  belly.position.set(0, 0.72, 0.24);
  bodyPivot.add(belly);

  // Collar + tail-side scarf ribbon (readable from behind!)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 10, 22), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.1;
  collar.position.set(0, 1.07, 0.05);
  bodyPivot.add(collar);

  const scarfTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.045), scarfMat);
  scarfTail1.position.set(-0.1, 0.96, -0.28);
  scarfTail1.rotation.set(0.45, 0, -0.18);
  bodyPivot.add(scarfTail1);

  const scarfTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.045), scarfMat);
  scarfTail2.position.set(0.08, 0.98, -0.29);
  scarfTail2.rotation.set(0.55, 0, 0.22);
  bodyPivot.add(scarfTail2);

  // Bell or moon pendant in front
  const bell = new THREE.Mesh(
    costume === 'moon_bell'
      ? new THREE.TorusGeometry(0.09, 0.032, 8, 16, Math.PI * 1.45)
      : new THREE.SphereGeometry(0.085, 12, 12),
    bellMat,
  );
  bell.position.set(0, 0.98, 0.34);
  if (costume === 'moon_bell') bell.rotation.z = 0.65;
  bodyPivot.add(bell);

  // Cute mini-backpack (gives crisp silhouette readability from behind!)
  const backpack = new THREE.Mesh(
    new THREE.BoxGeometry(costume === 'astronaut_hero' ? 0.44 : 0.38, 0.36, 0.2),
    new THREE.MeshStandardMaterial({
      color: backpackHex,
      roughness: 0.42,
      metalness: costume === 'astronaut_hero' ? 0.35 : 0.08,
    }),
  );
  backpack.position.set(0, 0.79, -0.34);
  backpack.castShadow = true;
  bodyPivot.add(backpack);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), creamMat);
  packFlap.position.set(0, 0.9, -0.45);
  bodyPivot.add(packFlap);

  // Optional superhero flowing cape for Kapten Zeze!
  let cape = null;
  if (costume === 'astronaut_hero') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: '#e11d48',
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    cape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.04), capeMat);
    cape.position.set(0, 0.72, -0.48);
    cape.rotation.x = 0.42;
    bodyPivot.add(cape);

    // Golden star emblem on cape & chest
    const starMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      metalness: 0.7,
      roughness: 0.2,
    });
    const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    chestStar.scale.set(1, 1, 0.45);
    chestStar.position.set(0, 0.8, 0.38);
    bodyPivot.add(chestStar);

    const backStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
    backStar.scale.set(1, 1, 0.3);
    backStar.position.set(0, 0.78, -0.52);
    backStar.rotation.x = 0.42;
    bodyPivot.add(backStar);
  }

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0.08);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 18), bodySolid);
  skull.scale.set(1.06, 0.96, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Expressive face plate on +Z (Three.js SphereGeometry places phi=PI/2 right at +Z!)
  const faceMat = new THREE.MeshStandardMaterial({
    map: catTextures.faces.happy,
    roughness: 0.65,
    metalness: 0.02,
  });
  const faceGeo = new THREE.SphereGeometry(
    0.432,
    20,
    16,
    Math.PI * 0.2,
    Math.PI * 0.6,
    Math.PI * 0.22,
    Math.PI * 0.56,
  );
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  facePlate.scale.set(1.03, 0.95, 0.96);
  head.add(facePlate);

  // Ears
  const earGeo = new THREE.ConeGeometry(0.16, 0.34, 4);
  const innerEarGeo = new THREE.ConeGeometry(0.095, 0.22, 4);
  [-0.27, 0.27].forEach((ex, i) => {
    const ear = new THREE.Group();
    ear.position.set(ex, 0.34, 0.02);
    ear.rotation.z = i === 0 ? 0.34 : -0.34;
    ear.rotation.y = i === 0 ? -0.25 : 0.25;
    const outer = new THREE.Mesh(earGeo, bodySolid);
    outer.castShadow = true;
    ear.add(outer);
    const inner = new THREE.Mesh(innerEarGeo, innerEarMat);
    inner.position.set(0, -0.02, 0.065);
    ear.add(inner);
    head.add(ear);
  });

  // Unique head costume accessories
  if (costume === 'bow') {
    const bowMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.4 });
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bowMat);
    bowKnot.position.set(0, 0.42, 0.14);
    head.add(bowKnot);
    [-0.13, 0.13].forEach((bx, idx) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bowMat);
      wing.scale.set(1.15, 0.78, 0.5);
      wing.position.set(bx, 0.43, 0.13);
      wing.rotation.z = idx === 0 ? 0.25 : -0.25;
      head.add(wing);
    });
  } else if (costume === 'headband') {
    const bandMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.055, 8, 24), bandMat);
    band.rotation.x = Math.PI / 2 - 0.15;
    band.position.set(0, 0.22, 0);
    head.add(band);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bandMat);
    knot.position.set(0, 0.18, -0.42);
    head.add(knot);
  } else if (costume === 'astronaut_hero') {
    // Space helmet translucent dome + golden crown rim + glowing antenna!
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 20, 18),
      new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.3,
      }),
    );
    dome.position.set(0, 0.04, 0.02);
    head.add(dome);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.05, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.78, roughness: 0.2 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, -0.29, 0.01);
    head.add(rim);

    const antennaPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.7, roughness: 0.2 }),
    );
    antennaPole.position.set(0, 0.65, -0.05);
    head.add(antennaPole);

    const antennaTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 10),
      new THREE.MeshStandardMaterial({
        color: '#fb7185',
        emissive: '#e11d48',
        emissiveIntensity: 0.8,
        roughness: 0.2,
      }),
    );
    antennaTip.position.set(0, 0.8, -0.05);
    head.add(antennaTip);
  }

  // Limbs helper (bottom-grounded pivots so feet hit y=0)
  const makeLimb = (isArm) => {
    const pivot = new THREE.Group();
    const len = isArm ? 0.32 : 0.34;
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isArm ? 0.1 : 0.12, len, 8, 12),
      bodySolid,
    );
    mesh.position.y = -len * 0.55;
    mesh.castShadow = true;
    pivot.add(mesh);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(isArm ? 0.11 : 0.135, 10, 10), creamMat);
    paw.scale.set(1, 0.72, 1.25);
    paw.position.set(0, -len - 0.05, 0.04);
    pivot.add(paw);
    return pivot;
  };

  const armL = makeLimb(true);
  armL.position.set(-0.37, 0.94, 0.04);
  bodyPivot.add(armL);

  const armR = makeLimb(true);
  armR.position.set(0.37, 0.94, 0.04);
  bodyPivot.add(armR);

  const legL = makeLimb(false);
  legL.position.set(-0.18, 0.48, 0);
  bodyPivot.add(legL);

  const legR = makeLimb(false);
  legR.position.set(0.18, 0.48, 0);
  bodyPivot.add(legR);

  // Fluffy curving tail pointing backward (-Z)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.58, -0.34);
  bodyPivot.add(tailPivot);

  const tailSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 8, 10), bodySolid);
  tailSeg1.position.set(0, 0.18, -0.18);
  tailSeg1.rotation.x = -0.82;
  tailPivot.add(tailSeg1);

  const tailSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 8, 10), bodySolid);
  tailSeg2.position.set(0, 0.42, -0.32);
  tailSeg2.rotation.x = -0.15;
  tailPivot.add(tailSeg2);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), creamMat);
  tailTip.position.set(0, 0.58, -0.33);
  tailPivot.add(tailTip);

  let currentExpr = 'happy';
  const setExpression = (expr) => {
    if (expr === currentExpr || !catTextures.faces[expr]) return;
    currentExpr = expr;
    faceMat.map = catTextures.faces[expr];
    faceMat.needsUpdate = true;
  };

  return {
    root,
    bodyPivot,
    head,
    armL,
    armR,
    legL,
    legR,
    tailPivot,
    scarfTail1,
    scarfTail2,
    cape,
    shadow,
    setExpression,
  };
}

export function buildChaserModel(textures, shadowMat) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const suitMat = new THREE.MeshStandardMaterial({
    color: '#1e3a8a',
    roughness: 0.62,
    metalness: 0.1,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.5,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.8,
    roughness: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#f2c1a0',
    roughness: 0.68,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.65,
    wireframe: true,
  });

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Chunky torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.52, 10, 18), suitMat);
  torso.position.set(0, 0.96, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Belt + gold buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.12, 18), beltMat);
  belt.position.set(0, 0.72, 0);
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), goldMat);
  buckle.position.set(0, 0.72, 0.46);
  bodyPivot.add(buckle);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0.04);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const faceGeo = new THREE.SphereGeometry(
    0.41,
    18,
    14,
    Math.PI * 0.2,
    Math.PI * 0.6,
    Math.PI * 0.22,
    Math.PI * 0.56,
  );
  const facePlate = new THREE.Mesh(
    faceGeo,
    new THREE.MeshStandardMaterial({ map: textures.chaserFace, roughness: 0.68 }),
  );
  head.add(facePlate);

  // Guard cap with visor & badge
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.39, 0.22, 18), suitMat);
  cap.position.set(0, 0.3, 0);
  head.add(cap);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.32), beltMat);
  visor.position.set(0, 0.21, 0.32);
  visor.rotation.x = 0.18;
  head.add(visor);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), goldMat);
  badge.position.set(0, 0.34, 0.41);
  head.add(badge);

  // Arms
  const makeArm = (hasNet) => {
    const pivot = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.38, 8, 12), suitMat);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
    hand.position.y = -0.5;
    pivot.add(hand);

    if (hasNet) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.04, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.72 }),
      );
      pole.position.set(0.04, -0.4, 0.45);
      pole.rotation.x = Math.PI * 0.42;
      pivot.add(pole);

      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 16), goldMat);
      hoop.position.set(0.04, -0.22, 1.15);
      pivot.add(hoop);

      const bag = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.58, 10, 4, true), netMat);
      bag.position.set(0.04, -0.22, 1.42);
      bag.rotation.x = Math.PI / 2;
      pivot.add(bag);
    }
    return pivot;
  };

  const armL = makeArm(false);
  armL.position.set(-0.52, 1.24, 0);
  bodyPivot.add(armL);

  const armR = makeArm(true);
  armR.position.set(0.52, 1.24, 0);
  bodyPivot.add(armR);

  // Legs
  const makeLeg = () => {
    const pivot = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 8, 12), suitMat);
    leg.position.y = -0.24;
    leg.castShadow = true;
    pivot.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.42), beltMat);
    boot.position.set(0, -0.5, 0.08);
    pivot.add(boot);
    return pivot;
  };

  const legL = makeLeg();
  legL.position.set(-0.22, 0.56, 0);
  bodyPivot.add(legL);

  const legR = makeLeg();
  legR.position.set(0.22, 0.56, 0);
  bodyPivot.add(legR);

  return {
    root,
    bodyPivot,
    head,
    armL,
    armR,
    legL,
    legR,
    shadow,
  };
}

export function buildObstacleModel(type, shared) {
  const group = new THREE.Group();
  const { geometries, materials } = shared;

  if (type === 'box') {
    // Stacked wooden crates
    const bottom = new THREE.Mesh(geometries.boxUnit, materials.crate);
    bottom.scale.set(1.55, 1.15, 1.35);
    bottom.position.y = 0.575;
    bottom.castShadow = true;
    bottom.receiveShadow = true;
    group.add(bottom);

    const top = new THREE.Mesh(geometries.boxUnit, materials.crate);
    top.scale.set(1.0, 0.85, 0.95);
    top.position.set(0.12, 1.56, 0.02);
    top.rotation.y = 0.16;
    top.castShadow = true;
    group.add(top);

    return {
      group,
      halfW: 0.76,
      halfD: 0.65,
      minY: 0,
      maxY: 1.95,
      canJumpOver: false,
      canSlideUnder: false,
      severity: 'high',
    };
  }

  if (type === 'fence') {
    // Low jumpable hazard barrier
    [-0.86, 0.86].forEach((px) => {
      const leg = new THREE.Mesh(geometries.boxUnit, materials.metalDark);
      leg.scale.set(0.14, 1.05, 0.14);
      leg.position.set(px, 0.525, 0);
      leg.castShadow = true;
      group.add(leg);

      const foot = new THREE.Mesh(geometries.boxUnit, materials.metalDark);
      foot.scale.set(0.26, 0.1, 0.68);
      foot.position.set(px, 0.05, 0);
      group.add(foot);
    });

    const board = new THREE.Mesh(geometries.boxUnit, materials.hazard);
    board.scale.set(2.0, 0.52, 0.16);
    board.position.y = 0.8;
    board.castShadow = true;
    group.add(board);

    // Little orange warning lights on top
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    [-0.82, 0.82].forEach((px) => {
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 10), beaconMat);
      beacon.position.set(px, 1.15, 0);
      group.add(beacon);
    });

    return {
      group,
      halfW: 0.96,
      halfD: 0.25,
      minY: 0,
      maxY: 1.12,
      canJumpOver: true,
      canSlideUnder: false,
      severity: 'low',
    };
  }

  if (type === 'highBarrier') {
    // Overhead sign gate to SLIDE under!
    [-1.02, 1.02].forEach((px) => {
      const post = new THREE.Mesh(geometries.boxUnit, materials.metalDark);
      post.scale.set(0.18, 2.75, 0.18);
      post.position.set(px, 1.375, 0);
      post.castShadow = true;
      group.add(post);
    });

    const topBeam = new THREE.Mesh(geometries.boxUnit, materials.hazard);
    topBeam.scale.set(2.26, 0.78, 0.24);
    topBeam.position.y = 1.82;
    topBeam.castShadow = true;
    group.add(topBeam);

    const arrowMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.4,
    });
    const cap = new THREE.Mesh(geometries.boxUnit, arrowMat);
    cap.scale.set(2.3, 0.14, 0.3);
    cap.position.y = 2.28;
    group.add(cap);

    return {
      group,
      halfW: 1.0,
      halfD: 0.28,
      minY: 1.4, // Cat sliding height is ~0.95 -> fits easily underneath!
      maxY: 2.35,
      canJumpOver: false,
      canSlideUnder: true,
      severity: 'low',
    };
  }

  if (type === 'rock') {
    // Chunky stylized boulders
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), materials.rock);
    main.scale.set(1.18, 0.88, 1.02);
    main.position.set(0, 0.56, 0);
    main.rotation.set(0.2, 0.7, 0.1);
    main.castShadow = true;
    group.add(main);

    const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), materials.rock);
    side.position.set(0.62, 0.32, 0.18);
    side.rotation.set(0.4, 1.2, 0);
    side.castShadow = true;
    group.add(side);

    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), materials.moss);
    moss.scale.set(1.3, 0.35, 1.1);
    moss.position.set(-0.22, 1.06, 0.08);
    group.add(moss);

    return {
      group,
      halfW: 0.86,
      halfD: 0.7,
      minY: 0,
      maxY: 1.1,
      canJumpOver: true,
      canSlideUnder: false,
      severity: 'low',
    };
  }

  // Colorful cartoon city vehicle (van / compact SUV)
  const carColors = ['#ef4444', '#06b6d4', '#8b5cf6', '#f97316', '#10b981'];
  const paint = carColors[Math.floor(Math.random() * carColors.length)];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: paint,
    roughness: 0.32,
    metalness: 0.25,
  });

  const chassis = new THREE.Mesh(geometries.boxUnit, bodyMat);
  chassis.scale.set(1.88, 0.96, 3.85);
  chassis.position.set(0, 0.82, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(geometries.boxUnit, bodyMat);
  cabin.scale.set(1.76, 0.86, 2.35);
  cabin.position.set(0, 1.66, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  // Windshield & rear glass
  const windshield = new THREE.Mesh(geometries.boxUnit, materials.glass);
  windshield.scale.set(1.56, 0.62, 2.42);
  windshield.position.set(0, 1.66, -0.15);
  group.add(windshield);

  // Headlights facing player (+Z so oncoming cars look crisp)
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fde047',
    emissiveIntensity: 0.75,
    roughness: 0.15,
  });
  [-0.6, 0.6].forEach((hx) => {
    const hl = new THREE.Mesh(geometries.boxUnit, headlightMat);
    hl.scale.set(0.36, 0.24, 0.1);
    hl.position.set(hx, 0.92, 1.94);
    group.add(hl);
  });

  // Bumpers
  const bumper = new THREE.Mesh(geometries.boxUnit, materials.metalDark);
  bumper.scale.set(1.94, 0.22, 4.02);
  bumper.position.set(0, 0.42, 0);
  group.add(bumper);

  // Wheels
  const wheelGeo = geometries.wheel.clone();
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPositions = [
    [-0.92, 0.36, 1.16],
    [0.92, 0.36, 1.16],
    [-0.92, 0.36, -1.16],
    [0.92, 0.36, -1.16],
  ];
  wheelPositions.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, materials.tire);
    tire.position.set(wx, wy, wz);
    group.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.29, 10), materials.hubcap);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, wy, wz);
    group.add(hub);
  });

  // Roof rack accents
  const roofStripe = new THREE.Mesh(geometries.boxUnit, materials.hubcap);
  roofStripe.scale.set(1.2, 0.08, 1.6);
  roofStripe.position.set(0, 2.13, -0.15);
  group.add(roofStripe);

  return {
    group,
    halfW: 0.9,
    halfD: 1.88,
    minY: 0,
    maxY: 2.18,
    canJumpOver: false,
    canSlideUnder: false,
    severity: 'high',
    isVehicle: true,
  };
}

export function buildCollectibleModel(type, shared) {
  const group = new THREE.Group();
  const { geometries, materials } = shared;

  if (type === 'coin') {
    const disc = new THREE.Mesh(geometries.coin, materials.coin);
    group.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 18), materials.coinRim);
    ring.rotation.y = Math.PI / 2;
    group.add(ring);
    return group;
  }

  if (type === 'heart') {
    const heart = new THREE.Mesh(geometries.heart, materials.heart);
    heart.scale.setScalar(0.88);
    group.add(heart);
    return group;
  }

  if (type === 'food') {
    // Cute stylized Japanese onigiri (triangle rice ball with crisp nori wrap!)
    const rice = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.68, 3), materials.rice);
    rice.scale.set(1.05, 1.0, 0.62);
    rice.position.y = 0.02;
    group.add(rice);

    const nori = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.34), materials.nori);
    nori.position.y = -0.16;
    group.add(nori);

    // Subtle rosy accent plate beneath
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.08, 14), materials.giftRibbon);
    dish.position.y = -0.34;
    group.add(dish);
    return group;
  }

  if (type === 'secret') {
    // Hidden Zeze surprise: glowing golden star with pink orbiting halo!
    const starMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.65,
      metalness: 0.72,
      roughness: 0.16,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), starMat);
    group.add(core);

    const haloMat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#e11d48',
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.3,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 22), haloMat);
    ring.rotation.x = Math.PI * 0.32;
    group.add(ring);

    const miniHeart = new THREE.Mesh(geometries.heart, materials.heart);
    miniHeart.scale.setScalar(0.32);
    miniHeart.position.set(0, 0.62, 0);
    group.add(miniHeart);
    return group;
  }

  // Mystery gift box (hidden surprise bonus from Zeze)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), materials.giftBox);
  group.add(box);
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.16), materials.giftRibbon);
  group.add(rib1);
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.74), materials.giftRibbon);
  group.add(rib2);
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 12), materials.giftRibbon);
  bowL.position.set(-0.12, 0.42, 0);
  bowL.rotation.z = 0.5;
  group.add(bowL);
  const bowR = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 12), materials.giftRibbon);
  bowR.position.set(0.12, 0.42, 0);
  bowR.rotation.z = -0.5;
  group.add(bowR);
  return group;
}

export function buildRoadSegment(length, shared) {
  const seg = new THREE.Group();
  const { textures, buildingMats } = shared;

  // Main 3-lane asphalt road (width 9.2m)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, length),
    new THREE.MeshStandardMaterial({
      map: textures.road,
      roughness: 0.86,
      metalness: 0.05,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  seg.add(road);

  // Left & right sidewalks
  const swMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.88,
    metalness: 0.02,
  });
  [-6.8, 6.8].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, length), swMat);
    sw.position.set(sx, 0.06, 0);
    sw.receiveShadow = true;
    seg.add(sw);
  });

  // Outer lush city park strips so edges never show void
  const grassMat = new THREE.MeshStandardMaterial({ color: '#65c466', roughness: 0.92 });
  [-17, 17].forEach((gx) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(16, length), grassMat);
    g.rotation.x = -Math.PI / 2;
    g.position.set(gx, 0.02, 0);
    seg.add(g);
  });

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.84 }),
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fde047',
    emissiveIntensity: 0.9,
  });

  // Build left & right city skyline buildings
  [-1, 1].forEach((side) => {
    const bMat = buildingMats[Math.floor(Math.random() * buildingMats.length)];
    const bH = 7.5 + Math.random() * 11;
    const bW = 5.4 + Math.random() * 2.2;
    const bD = length * 0.46;

    [-length * 0.25, length * 0.25].forEach((bz, idx) => {
      const h = idx === 0 ? bH : 6.5 + Math.random() * 10;
      const mat = idx === 0 ? bMat : buildingMats[Math.floor(Math.random() * buildingMats.length)];
      const building = new THREE.Mesh(new THREE.BoxGeometry(bW, h, bD), mat);
      building.position.set(side * (11.6 + bW * 0.12), h * 0.5, bz);
      seg.add(building);

      // Clean rooftop trim cap
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(bW + 0.35, 0.42, bD + 0.35),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }),
      );
      roof.position.set(building.position.x, h + 0.2, bz);
      seg.add(roof);

      // Cute ground-floor café awning facing street
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.18, bD * 0.68),
        new THREE.MeshStandardMaterial({
          color: Math.random() > 0.5 ? '#fb7185' : '#14b8a6',
          roughness: 0.6,
        }),
      );
      awning.position.set(side * (11.6 - bW * 0.42), 2.7, bz);
      awning.rotation.z = side * 0.28;
      seg.add(awning);
    });

    // Stylized rounded tree
    const tree = new THREE.Group();
    tree.position.set(side * 6.0, 0.18, (Math.random() - 0.5) * length * 0.45);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.5, 8), trunkMat);
    trunk.position.y = 0.75;
    tree.add(trunk);
    const crownMat = leafMats[Math.floor(Math.random() * leafMats.length)];
    const crown1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), crownMat);
    crown1.position.y = 1.95;
    tree.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), crownMat);
    crown2.position.set(side * -0.45, 1.75, 0.35);
    tree.add(crown2);
    seg.add(tree);

    // Street lamp
    const lamp = new THREE.Group();
    lamp.position.set(side * 5.2, 0.18, -length * 0.4);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.2, 8), poleMat);
    pole.position.y = 2.1;
    lamp.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), poleMat);
    arm.position.set(-side * 0.5, 4.15, 0);
    lamp.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bulbMat);
    bulb.position.set(-side * 0.95, 3.98, 0);
    lamp.add(bulb);
    seg.add(lamp);
  });

  return seg;
}
