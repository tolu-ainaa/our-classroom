"""Turns numbered pictures into an MP4 that old iPads and phones can play. Run by tools/encode-video.ts."""

import sys
from pathlib import Path

import bpy

folder, out, rate = sys.argv[sys.argv.index("--") + 1 :]
frames = sorted(Path(folder).glob("*.jpg"))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
strips = scene.sequence_editor_create().strips
strip = strips.new_image("frames", str(frames[0]), channel=1, frame_start=1)
for frame in frames[1:]:
    strip.elements.append(frame.name)
strip.frame_final_duration = len(frames)

render = scene.render
render.resolution_x, render.resolution_y = strip.elements[0].orig_width, strip.elements[0].orig_height
render.fps = int(rate)
scene.frame_start, scene.frame_end = 1, len(frames)
scene.view_settings.view_transform = "Standard"  # keep the colours exactly as they are

render.image_settings.media_type = "VIDEO"
render.image_settings.file_format = "FFMPEG"
render.ffmpeg.format = "MPEG4"
render.ffmpeg.codec = "H264"
render.ffmpeg.audio_codec = "NONE"
render.ffmpeg.constant_rate_factor = "MEDIUM"
render.ffmpeg.ffmpeg_preset = "BEST"
render.ffmpeg.gopsize = int(rate) * 2
render.filepath = out
render.use_file_extension = False
bpy.ops.render.render(animation=True)
