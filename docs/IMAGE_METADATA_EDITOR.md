# Image metadata editor

Route: `/image-metadata-editor`. Listed under Image Tools and the Photo tools menu.

## Features

- Inspect EXIF, GPS, XMP, IPTC/Photoshop, comments, and PNG text information.
- Remove existing metadata or replace it with title, author, description, copyright, keywords, creation date, and software fields.
- JPEG and WebP descriptive fields use standard XMP; PNG includes XMP and UTF-8 iTXt fields.
- All image processing happens in the browser. Image bytes are not uploaded to an API.
- Format detection uses file signatures rather than trusting extensions. Maximum input size: 30 MB.
- Separate download copies preserve the original file. Compressed pixel payloads are copied without recompression; transparency and animation data are retained.

## Appearance information

By default, the tool keeps ICC/color information and only the EXIF orientation tag when needed to preserve display. All other EXIF tags, including GPS and camera properties, are removed. Turn off the appearance checkbox to remove these profiles and orientation as well. This can change displayed orientation or colors without changing the encoded pixels.

JPEG rendering markers such as JFIF and Adobe color transform are retained; JFIF thumbnails are discarded. PNG rendering, transparency, and APNG frame chunks are retained. WebP extended-container metadata flags and RIFF length are rebuilt to match the output.

This tool edits embedded metadata. It does not change filenames or operating-system file timestamps, and cannot remove information visibly printed in the image. Supported formats are JPEG, PNG, and WebP; GIF, HEIC, TIFF, AVIF, and SVG are not accepted.

## Verification

Twelve regression tests cover metadata round trips for all three formats, XML escaping, corrupt/truncated files, compressed PNG text, GPS removal in all three formats, JPEG orientation/color retention, lossless WebP alpha, WebP animation timing/frames, and byte-identical compressed image payloads.

Browser checks used a generated JPEG with sample author and GPS fields. Downloaded copies were independently read with exifr and decoded with Sharp: GPS and original author were absent from the cleaned copy, new author metadata was present in the edited copy, and decoded pixels were unchanged.
