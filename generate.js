import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  VerticalAlign,
  AlignmentType,
  WidthType
} from 'docx';
import fs from 'fs';

const doc = new Document({
  sections: [
    {
      children: [
        // Title
        new Paragraph({
          text: 'Analiza Legii 350/2001',
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          run: {
            bold: true,
            size: 28,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Privind Regimul Juridic al Terenurilor Agricole și Silvice',
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
          run: {
            size: 22,
            color: '666666'
          }
        }),

        // Introduction
        new Paragraph({
          text: 'Cap. 1 — Dispoziții Generale',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 200 },
          run: {
            bold: true,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Legea 350/2001 reglementează regimul juridic al utilizării terenurilor agricole și silvice, cu aplicabilitate în domeniul urbanismului și amenajării teritoriului.',
          spacing: { after: 200 },
          alignment: AlignmentType.JUSTIFIED
        }),

        new Paragraph({
          text: 'Articole Cheie:',
          run: { bold: true, size: 22 },
          spacing: { after: 100 }
        }),

        // Article list
        new Paragraph({
          text: '• Art. 1: Obiect și domeniu de aplicare',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Art. 2: Definiții - teren agricol, teren silvic, zonă urbanizată',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Art. 3: Principii generale de utilizare',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Art. 4: Drepturi și obligații ale proprietarilor',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Art. 5: Proceduri de schimbare a destinației terenului',
          spacing: { after: 200 },
          indent: { left: 720 }
        }),

        // Chapter 2
        new Paragraph({
          text: 'Cap. 2 — Indicatori Urbanistici și Parametri de Edificare',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 200 },
          run: {
            bold: true,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Definiții și Calcule Fundamentale:',
          run: { bold: true, size: 22 },
          spacing: { after: 200 }
        }),

        // Table with indicators
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              height: { value: 400, rule: 'auto' },
              children: [
                new TableCell({
                  children: [new Paragraph({ text: 'Indicator', run: { bold: true, color: 'FFFFFF' } })],
                  shading: { fill: '2E5090' },
                  verticalAlign: VerticalAlign.CENTER,
                  width: { size: 25, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'Simbol', run: { bold: true, color: 'FFFFFF' } })],
                  shading: { fill: '2E5090' },
                  verticalAlign: VerticalAlign.CENTER,
                  width: { size: 15, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'Definiție', run: { bold: true, color: 'FFFFFF' } })],
                  shading: { fill: '2E5090' },
                  verticalAlign: VerticalAlign.CENTER,
                  width: { size: 40, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'Interval Tipic', run: { bold: true, color: 'FFFFFF' } })],
                  shading: { fill: '2E5090' },
                  verticalAlign: VerticalAlign.CENTER,
                  width: { size: 20, type: WidthType.PERCENTAGE }
                })
              ]
            }),

            // POT Row
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({
                    text: 'Procent Ocupare Teren',
                    run: { bold: true }
                  })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 25, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'POT' })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 15, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({
                    text: 'Raportul dintre aria construită la sol și aria terenului proprietății'
                  })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 40, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: '20% - 60%' })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 20, type: WidthType.PERCENTAGE }
                })
              ]
            }),

            // CUT Row
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({
                    text: 'Coeficient de Utilizare Teren',
                    run: { bold: true }
                  })],
                  shading: { fill: 'F5F5F5' },
                  width: { size: 25, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'CUT' })],
                  shading: { fill: 'F5F5F5' },
                  width: { size: 15, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({
                    text: 'Raportul dintre aria totală construită (toate etajele) și aria terenului'
                  })],
                  shading: { fill: 'F5F5F5' },
                  width: { size: 40, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: '0.5 - 3.0' })],
                  shading: { fill: 'F5F5F5' },
                  width: { size: 20, type: WidthType.PERCENTAGE }
                })
              ]
            }),

            // Rh Row
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({
                    text: 'Regim de Înălțime',
                    run: { bold: true }
                  })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 25, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'Rh' })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 15, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({
                    text: 'Înălțimea maximă admisibilă a construcțiilor exprimată în niveluri sau metri'
                  })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 40, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ text: 'S (parter) - P+10' })],
                  shading: { fill: 'E8F0F8' },
                  width: { size: 20, type: WidthType.PERCENTAGE }
                })
              ]
            })
          ]
        }),

        new Paragraph({ text: '' }),

        // Chapter 3
        new Paragraph({
          text: 'Cap. 3 — Proceduri și Permisiuni',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 200 },
          run: {
            bold: true,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Schimbarea destinației terenului necesită:',
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: '• Certificat de urbanism și aviz de oportunitate',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Plan Urbanistic General (PUG) aprobat',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Respectarea regulamentelor locale de urbanism',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Consultări publice conform legislației',
          spacing: { after: 80 },
          indent: { left: 720 }
        }),
        new Paragraph({
          text: '• Autorizație de construire',
          spacing: { after: 200 },
          indent: { left: 720 }
        }),

        // Chapter 4
        new Paragraph({
          text: 'Cap. 4 — Exemple de Aplicare',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 200 },
          run: {
            bold: true,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Caz Practic: Dezvoltare Ansamblu Mixt',
          run: { bold: true, size: 22 },
          spacing: { after: 100 }
        }),

        new Paragraph({
          text: 'Teren: 10,000 m²',
          spacing: { after: 80 },
          run: { bold: true }
        }),

        new Paragraph({
          text: 'POT = 40% → Aria construită la sol = 4,000 m²',
          spacing: { after: 80 }
        }),

        new Paragraph({
          text: 'CUT = 2.0 → Aria totală construită = 20,000 m² (parter + 4 etaje)',
          spacing: { after: 80 }
        }),

        new Paragraph({
          text: 'Rh = P+5 → Maximum 6 niveluri cu parter',
          spacing: { after: 200 }
        }),

        // Conclusion
        new Paragraph({
          text: 'Cap. 5 — Concluzii',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 200 },
          run: {
            bold: true,
            color: '2E5090'
          }
        }),

        new Paragraph({
          text: 'Legea 350/2001 stabilește cadrul juridic pentru gestionarea terenurilor agricole și silvice, cu indicatori urbanistici standardizați (POT, CUT, Rh) pentru asigurarea dezvoltării urbane echilibrate și sustenabile.',
          spacing: { after: 200 },
          alignment: AlignmentType.JUSTIFIED
        }),

        new Paragraph({
          text: 'Conformitatea cu acești parametri este obligatorie pentru orice schimbare de destinație a terenului.',
          spacing: { after: 400 },
          alignment: AlignmentType.JUSTIFIED,
          run: { italic: true }
        }),

        // Footer
        new Paragraph({
          text: 'Document generat de UrbAI — Urban Planning AI Assistant',
          spacing: { before: 200 },
          alignment: AlignmentType.CENTER,
          run: {
            size: 16,
            color: '999999',
            italic: true
          }
        })
      ]
    }
  ]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync('test-urbai.docx', buffer);
  console.log('✅ Document DOCX creat cu succes: test-urbai.docx');
  console.log('📍 Locație: ' + process.cwd() + '/test-urbai.docx');
  console.log('📦 Dimensiune: ' + (buffer.length / 1024).toFixed(2) + ' KB');
}).catch(err => {
  console.error('❌ Eroare la crearea documentului:', err);
  process.exit(1);
});
