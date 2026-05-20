import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    console.log('GEMVC AI Extension is now active!');

    let disposable = vscode.commands.registerCommand('vscode-gemvc-ai.generateCode', async () => {
        // ۱. گرفتن پرامپت از تو
        const userInput = await vscode.window.showInputBox({
            prompt: 'What do you want to generate for GEMVC? (e.g., User API endpoint)',
            placeHolder: 'e.g., Create Product controller'
        });

        if (!userInput) {
            return; // اگر منصرف شدی و چیزی ننوشتی
        }

        // ۲. نمایش نوار پیشرفت در ادیتور
        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "GEMVC Agent is thinking...",
            cancellable: false
        }, async (progress) => {
            try {
                // 3. Send request to Ollama with strict GEMVC system constraints
                const response = await fetch('http://localhost:11434/api/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        model: 'gem-agent',
                        system: 'You are the strict GEMVC PHP Architect. You ONLY write pure PHP code using the GEMVC 4-layer architecture (ApiService, Controller, Model, Table). NEVER use JavaScript, Python, or Java. If the user asks for  full , 4 layer CRUD or endpoint, generate the 4 PHP classes for it.',
                        prompt: `Generate GEMVC code for the following request: ${userInput}`,
                        stream: false
                    })
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json() as any;
                const generatedText = data.response;

                // ۴. نوشتن کد تولید شده در فایلی که باز است
                const editor = vscode.window.activeTextEditor;
                if (editor) {
                    editor.edit(editBuilder => {
                        editBuilder.insert(editor.selection.active, generatedText);
                    });
                } else {
                    // اگر فایلی باز نبود، یک فایل جدید PHP برایت باز می‌کند
                    const doc = await vscode.workspace.openTextDocument({ content: generatedText, language: 'php' });
                    vscode.window.showTextDocument(doc);
                }

            } catch (error) {
                vscode.window.showErrorMessage('Error connecting to Ollama: ' + String(error));
            }
        });
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}