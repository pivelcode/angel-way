// Amplía 4× una carpeta de PNG en orden con la superresolución de video de macOS 26 (VideoToolbox).
// Cada frame usa el anterior como referencia, así el detalle no parpadea entre frames.
// Uso: upscale <carpeta_entrada> <carpeta_salida> <ancho_final>     (lo llama scripts/upscale_frames.sh)
import VideoToolbox
import CoreImage

func die(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }
let a = CommandLine.arguments
guard a.count == 4, let outW = Double(a[3]) else { die("Uso: upscale <entrada> <salida> <ancho>") }
let names = try FileManager.default.contentsOfDirectory(atPath: a[1]).filter { $0.hasSuffix(".png") }.sorted()
guard let f0 = names.first, let first = CIImage(contentsOf: URL(fileURLWithPath: a[1] + "/" + f0)) else { die("Sin PNG en \(a[1])") }
let w = Int(first.extent.width), h = Int(first.extent.height)
guard let cfg = VTSuperResolutionScalerConfiguration(frameWidth: w, frameHeight: h, scaleFactor: 4, inputType: .video,
    usePrecomputedFlow: false, qualityPrioritization: .normal, revision: .revision1) else { die("Tamaño no admitido: \(w)x\(h)") }
guard cfg.configurationModelStatus == .ready else { die("Falta el modelo de Apple: descargarlo con downloadConfigurationModel") }

let srgb = CGColorSpace(name: CGColorSpace.sRGB)!
let ci = CIContext(options: [.workingColorSpace: srgb, .cacheIntermediates: false])
func buffer(_ attrs: [String: Any], _ w: Int, _ h: Int) -> CVPixelBuffer {
  var pb: CVPixelBuffer?
  let f = (attrs[kCVPixelBufferPixelFormatTypeKey as String] as? [NSNumber])?.first?.uint32Value
    ?? (attrs[kCVPixelBufferPixelFormatTypeKey as String] as? NSNumber)?.uint32Value ?? kCVPixelFormatType_64RGBAHalf
  let r = CVPixelBufferCreate(nil, w, h, f, [kCVPixelBufferIOSurfacePropertiesKey as String: [:]] as CFDictionary, &pb)
  guard r == 0, let pb else { die("Sin memoria de video (\(r))") }
  return pb
}
// el modelo deja el alfa en NaN y eso arruina la imagen al convertirla
func opaque(_ b: CVPixelBuffer) {
  CVPixelBufferLockBaseAddress(b, []); defer { CVPixelBufferUnlockBaseAddress(b, []) }
  let base = CVPixelBufferGetBaseAddress(b)!, row = CVPixelBufferGetBytesPerRow(b), w = CVPixelBufferGetWidth(b)
  for y in 0..<CVPixelBufferGetHeight(b) {
    let p = (base + y * row).assumingMemoryBound(to: UInt16.self)
    for x in 0..<w { p[x * 4 + 3] = 0x3C00 }   // 1,0 en Float16
  }
}
let proc = VTFrameProcessor()
try proc.startSession(configuration: cfg)
var prev: VTFrameProcessorFrame?, prevOut: VTFrameProcessorFrame?
for (i, n) in names.enumerated() {
  try await { () async throws in
    let t = CMTime(value: CMTimeValue(i), timescale: 24)
    let sb = buffer(cfg.sourcePixelBufferAttributes, w, h), db = buffer(cfg.destinationPixelBufferAttributes, w * 4, h * 4)
    ci.render(CIImage(contentsOf: URL(fileURLWithPath: a[1] + "/" + n))!, to: sb, bounds: first.extent, colorSpace: srgb)
    let src = VTFrameProcessorFrame(buffer: sb, presentationTimeStamp: t)!, dst = VTFrameProcessorFrame(buffer: db, presentationTimeStamp: t)!
    guard let p = VTSuperResolutionScalerParameters(sourceFrame: src, previousFrame: prev, previousOutputFrame: prevOut, opticalFlow: nil,
      submissionMode: i == 0 ? .random : .sequential, destinationFrame: dst) else { die("Parámetros no válidos en \(n)") }
    _ = try await proc.process(parameters: p)
    opaque(db)
    prev = src; prevOut = dst
    let s = outW / Double(w * 4)
    let im = CIImage(cvPixelBuffer: db, options: [.colorSpace: srgb]).applyingFilter("CILanczosScaleTransform", parameters: [kCIInputScaleKey: s, kCIInputAspectRatioKey: 1])
    try ci.writePNGRepresentation(of: im, to: URL(fileURLWithPath: a[2] + "/" + n), format: .RGBA8, colorSpace: srgb)
  }()
}
proc.endSession()
print("\(names.count) frames ampliados")
