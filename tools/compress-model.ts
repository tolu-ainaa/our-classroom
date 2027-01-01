import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

/**
 * Makes a model smaller to download. Positions are rounded to a fraction of a millimetre,
 * then packed. The app unpacks them with the small decoder that comes with three.js.
 */
export async function compressModel(from: string, to: string): Promise<void> {
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const model = await io.read(from);
  await model.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(to, model);
}
