// Point d'entrée du bundle Three.js du musée : uniquement les classes utilisées par les salles 3D.
// Régénérer : npm run build:three  (sortie : public/vendor/three-musee.js, servi en 'self' pour la CSP)
export {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Group, Mesh, Points, InstancedMesh, Object3D,
  HemisphereLight, DirectionalLight, PointLight, AmbientLight, SpotLight,
  MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, PointsMaterial, LineBasicMaterial, LineSegments, Line,
  BufferGeometry, Float32BufferAttribute, CylinderGeometry, SphereGeometry, BoxGeometry, CircleGeometry, PlaneGeometry,
  TorusGeometry, ConeGeometry, IcosahedronGeometry, RingGeometry, LatheGeometry, EdgesGeometry, OctahedronGeometry, DodecahedronGeometry,
  CanvasTexture, SRGBColorSpace, BackSide, DoubleSide, FrontSide, Vector2, Vector3, MathUtils, ACESFilmicToneMapping
} from 'three';
