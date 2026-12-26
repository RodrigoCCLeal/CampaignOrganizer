# Lê imagens com o reconhecimento de texto do próprio Windows, neste computador e sem internet.
# Recebe pela entrada padrão uma imagem por linha, em base64, e devolve um JSON por linha: largura, altura e
# as linhas lidas, com o retângulo de cada uma. Não grava nada.
param([Parameter(Mandatory)][string]$Idioma)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$comoTarefa = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function Wait-Operacao($operacao, $tipo) {
  $tarefa = $comoTarefa.MakeGenericMethod($tipo).Invoke($null, @($operacao))
  $null = $tarefa.Wait()
  $tarefa.Result
}

$motor = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Idioma))
if ($null -eq $motor) {
  [Console]::Error.WriteLine("O Windows não tem o reconhecimento de texto do idioma $Idioma instalado.")
  exit 1
}
while ($null -ne ($entrada = [Console]::In.ReadLine())) {
  $memoria = New-Object IO.MemoryStream (, [Convert]::FromBase64String($entrada))
  $fluxo = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memoria)
  $decodificador = Wait-Operacao ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($fluxo)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $imagem = Wait-Operacao ($decodificador.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $lido = Wait-Operacao ($motor.RecognizeAsync($imagem)) ([Windows.Media.Ocr.OcrResult])
  $linhas = @(foreach ($linha in $lido.Lines) {
      $retangulos = @($linha.Words | ForEach-Object { $_.BoundingRect })
      @{
        x0 = [Math]::Round(($retangulos | ForEach-Object { $_.X } | Measure-Object -Minimum).Minimum)
        y0 = [Math]::Round(($retangulos | ForEach-Object { $_.Y } | Measure-Object -Minimum).Minimum)
        x1 = [Math]::Round(($retangulos | ForEach-Object { $_.X + $_.Width } | Measure-Object -Maximum).Maximum)
        y1 = [Math]::Round(($retangulos | ForEach-Object { $_.Y + $_.Height } | Measure-Object -Maximum).Maximum)
        texto = $linha.Text
      }
    })
  ConvertTo-Json -Compress -Depth 4 @{ largura = $imagem.PixelWidth; altura = $imagem.PixelHeight; linhas = $linhas }
  $imagem.Dispose()
  $memoria.Dispose()
}
