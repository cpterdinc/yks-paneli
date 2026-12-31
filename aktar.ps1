param([string]$Kaynak = (Split-Path -Parent $PSScriptRoot))
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Read-Part($zip,$path) {
 $entry=$zip.GetEntry($path)
 if ($entry) { $reader=[IO.StreamReader]::new($entry.Open()); try { [xml]$reader.ReadToEnd() } finally { $reader.Dispose() } }
}
foreach ($file in Get-ChildItem -LiteralPath $Kaynak -Filter *.xlsx | Where-Object BaseName -in "Deneme Analiz","Tercih Listem") {
 $zip=[IO.Compression.ZipFile]::OpenRead($file.FullName)
 try {
 $book=Read-Part $zip 'xl/workbook.xml'
 $rels=Read-Part $zip 'xl/_rels/workbook.xml.rels'
 $shared=@((Read-Part $zip 'xl/sharedStrings.xml').sst.si | ForEach-Object { $_.InnerText })
 $out=[ordered]@{}
 foreach ($sheet in $book.workbook.sheets.sheet) {
 $id=$sheet.GetAttribute('id','http://schemas.openxmlformats.org/officeDocument/2006/relationships')
 $target=($rels.Relationships.Relationship | Where-Object Id -eq $id).Target
 $path=if($target.StartsWith('/')){$target.TrimStart('/')}else{"xl/$target"}
 $rows=@( (Read-Part $zip $path).worksheet.sheetData.row | ForEach-Object {
 $cells=[ordered]@{}
 foreach($c in $_.c) {
 if ($c.t -eq 's') {$v=$shared[[int]$c.v]} elseif ($c.t -eq 'inlineStr') {$v=$c.is.InnerText} else {$v=$c.v}
 if ($null -ne $v -and "$v" -ne '') {$cells[($c.r -replace '\d','')]=$v}
 }
 if($cells.Count) {$cells}
 })
 $out[$sheet.name]=$rows
 }
 if ($file.BaseName -eq 'Deneme Analiz') { $deneme=$out['DENEME ANALİZ'] }
 else { $tercih=$out['data'] }
 } finally {$zip.Dispose()}
}
if (!$deneme -or !$tercih) { throw 'İki Excel dosyası da gerekli.' }
function Num($value) {
 if ($null -ne $value -and "$value" -match '^-?\d+([.,]\d+)?$') {
   [math]::Round([double]::Parse("$value".Replace(',','.'),[cultureinfo]::InvariantCulture),5)
 }
}
function Session($r,$total,$correct,$wrong,$subjects,$points,$rank,$people) {
 if ((Num $r[$correct]) + (Num $r[$wrong]) -le 0 -or $null -eq (Num $r[$total])) { return }
 @{
   net=Num $r[$total]; correct=Num $r[$correct]; wrong=Num $r[$wrong]
   subjects=@($subjects | ForEach-Object { ,@(Num $r[$_]) } | ForEach-Object { if($_.Count){$_[0]}else{$null} })
   points=Num $r[$points]; rank=$r[$rank]; people=Num $r[$people]
 }
}
$seen=@{}
$exams=@(foreach($r in $deneme) {
 if($r.A -notmatch '^\d{6}$') { continue }
 $date=[datetime]::ParseExact(('20'+$r.A),'yyyyMMdd',[cultureinfo]::InvariantCulture).ToString('yyyy-MM-dd')
 $t=Session $r AE AC AD @('I','L','U','AB') AF AG AM
 $a=Session $r BB AZ BA @('AP','AS','AV','AY') BC BD BJ
 if(!$t -and !$a) {continue}
 if($t) {
   $t.social=@(foreach($columns in @('M N','O P','Q R','S T')) {
     $correctColumn,$wrongColumn=$columns.Split()
     $correct=Num $r[$correctColumn]
     $wrong=Num $r[$wrongColumn]
     if($null -ne $correct -and $null -ne $wrong) { $correct - $wrong/4 }
     else { $null }
   })
   $t.science=@(foreach($columns in @('V W','X Y','Z AA')) {
     $correctColumn,$wrongColumn=$columns.Split()
     $correct=Num $r[$correctColumn]
     $wrong=Num $r[$wrongColumn]
     if($null -ne $correct -and $null -ne $wrong) { $correct - $wrong/4 }
     else { $null }
   })
 }
 if($a) {
   $correctColumns=@('AN','AQ','AT','AW')
   $wrongColumns=@('AO','AR','AU','AX')
   for($i=0; $i -lt $correctColumns.Count; $i++) {
     $correct=Num $r[$correctColumns[$i]]
     $wrong=Num $r[$wrongColumns[$i]]
     if($null -ne $correct -and $null -ne $wrong) {
       $a.subjects[$i]=$correct - $wrong/4
     }
   }
 }
 $key=@($date,$r.B,$r.C,$r.D,$r.E,$t.net,$a.net,($t.subjects -join ','),($a.subjects -join ',')) -join '|'
 if($seen.ContainsKey($key)){
   $old=$seen[$key]
   foreach($type in 'tyt','ayt'){
     if($old[$type]){
       $new=if($type -eq 'tyt'){$t}else{$a}
       foreach($field in 'points','rank','people'){if(!$old[$type][$field]){$old[$type][$field]=$new[$field]}}
     }
   }
   if(!$old.detail){$old.detail=$r.F}
   continue
 }
 $exam=@{date=$date; center=$r.B; name=("$($r.C)").Trim(); no=$r.E; detail=$r.F; type=$r.D; tyt=$t; ayt=$a}
 $seen[$key]=$exam
 $exam
})
$preferences=@(foreach($r in $tercih){
 if($r.A -notmatch '^\d+$'){continue}
 @{order=Num $r.A; code=$r.B; university=$r.C; faculty=$r.D; program=$r.E; type=$r.F; city=$r.G; funding=$r.I; rank=Num $r.K; points=Num $r.L; year=Num $r.M; source=$r.N}
})
$goalRow=$deneme | Where-Object S -eq 'AYT Matematik' | Select-Object -Last 1
$goalHeader=$deneme | Where-Object S -eq 'HEDEFLERİN' | Select-Object -Last 1
$data=@{exams=@($exams | Sort-Object -Stable date); preferences=$preferences; goals=@{name=("$($goalHeader.Z) $($goalHeader.AS)").Trim(); ayt=Num $goalRow.BA}}
('window.YKS = ' + ($data | ConvertTo-Json -Depth 9 -Compress) + ';') | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'veri.js') -Encoding utf8
Write-Output "$($exams.Count) deneme satırı ve $($preferences.Count) tercih aktarıldı."





