import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {weld,quantize,meshopt,reorder,simplify} from '@gltf-transform/functions'; import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await MeshoptEncoder.ready; const [,,a,b]=process.argv; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder}); const d=await io.read(a)
await d.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16,quantizeNormal:8,quantizeColor:8,quantizeWeight:8}),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16}))
await io.write(b,d)
