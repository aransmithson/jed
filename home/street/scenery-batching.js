// Most of the model consists of repeated opaque toy parts. Keep their world
// transforms and individual paint colors, but draw identical molds together.
export function batchStaticScenery(T, scene) {
  scene.updateMatrixWorld(true);
  const groups = new Map();
  const location = new T.Vector3();
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    const m = mesh.material;
    if (Array.isArray(m) || m.transparent || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial)) return;
    const flatPaint = !m.map && !m.bumpMap && !m.emissiveMap && (!m.emissive || !m.emissive.getHex());
    const paint = flatPaint ? [m.type, m.roughness, m.metalness, m.toneMapped, m.side].join(':') : m.uuid;
    location.setFromMatrixPosition(mesh.matrixWorld);
    const region = location.z < 1.65 && Math.abs(location.x) < 5.16 ? 'room' : (location.x < -6 ? 'west' : location.x > 6 ? 'east' : 'street');
    const key = [region, mesh.geometry.uuid, paint, mesh.castShadow, mesh.receiveShadow].join('/');
    if (!groups.has(key)) groups.set(key, { list: [], flatPaint });
    groups.get(key).list.push(mesh);
  });
  for (const { list, flatPaint } of groups.values()) {
    if (list.length < 3) continue;
    const first = list[0];
    const material = flatPaint ? first.material.clone() : first.material;
    if (flatPaint) material.color.set(0xffffff);
    const batch = new T.InstancedMesh(first.geometry, material, list.length);
    batch.castShadow = first.castShadow; batch.receiveShadow = first.receiveShadow;
    list.forEach((mesh, index) => {
      batch.setMatrixAt(index, mesh.matrixWorld);
      if (flatPaint) batch.setColorAt(index, mesh.material.color);
      mesh.removeFromParent();
    });
    batch.computeBoundingSphere();
    scene.add(batch);
  }
}
