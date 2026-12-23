; Complementos ao instalador que o Tauri gera. Ver "Instalador" em docs/desenvolvimento.md.

; O Tauri encerra à força o app que estiver aberto, sem a pergunta que ele faz quando algo não
; pôde ser salvo. Aqui o app é fechado pela janela, como o Mestre faria; se ele continuar
; aberto, nada é instalado nem removido.
!macro FecharOAplicativo
  !define ID ${__LINE__}
  procurar_${ID}:
    FindWindow $R0 "Tauri Window" "${PRODUCTNAME}"
    StrCmp $R0 0 fechado_${ID}
    IfSilent fechar_${ID}
    StrCmp $PassiveMode 1 fechar_${ID}
    MessageBox MB_OKCANCEL|MB_ICONINFORMATION \
      "O ${PRODUCTNAME} está aberto.$\nClique em OK para fechá-lo e continuar." IDOK fechar_${ID}
    Goto desistir_${ID}
  fechar_${ID}:
    System::Call 'user32::GetWindowThreadProcessId(p R0, *i .R1)'
    System::Call 'kernel32::OpenProcess(i 0x100000, i 0, i R1) p .R2' ; SYNCHRONIZE
    System::Call 'user32::PostMessageW(p R0, i ${WM_CLOSE}, p 0, p 0)'
    System::Call 'kernel32::WaitForSingleObject(p R2, i 10000) i .R3'
    System::Call 'kernel32::CloseHandle(p R2)'
    StrCmp $R3 0 procurar_${ID} ; Pode haver outra janela do app.
    IfSilent desistir_${ID}
    StrCmp $PassiveMode 1 desistir_${ID}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION \
      "O ${PRODUCTNAME} continua aberto. Veja na janela dele se há mudanças não salvas e tente de novo." \
      IDRETRY procurar_${ID}
  desistir_${ID}:
    Abort "O ${PRODUCTNAME} continua aberto. Nada foi mudado."
  fechado_${ID}:
  !undef ID
!macroend

!macro NSIS_HOOK_PREINSTALL
  !insertmacro FecharOAplicativo
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !insertmacro FecharOAplicativo

  ; Vale também para `uninstall.exe /DELETEAPPDATA`. Se uma versão nova do Tauri mudar o nome
  ; da variável, a geração do instalador falha em vez de voltar a apagar os dados.
  StrCpy $DeleteAppDataCheckboxState 0
!macroend

; A página de confirmação do Tauri oferece "Remover dados do programa", que apaga o Conteúdo
; próprio e os Pacotes, e ela também aparece ao atualizar. Aqui a página fica sem a opção.
!macroundef MUI_UNPAGE_CONFIRM
!macro MUI_UNPAGE_CONFIRM
  !undef MUI_PAGE_CUSTOMFUNCTION_SHOW
  !undef MUI_PAGE_CUSTOMFUNCTION_LEAVE
  !insertmacro MUI_UNPAGE_INIT
  !insertmacro MUI_PAGEDECLARATION_CONFIRM
!macroend
