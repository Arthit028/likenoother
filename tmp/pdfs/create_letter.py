from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, KeepTogether
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.lib.utils import ImageReader
from pathlib import Path

root = Path(r"C:\Users\uSeR\Documents\ChatGPT\Sale website")
out = root / "output" / "pdf" / "like-no-other-facebook-page-admin-declaration.pdf"
logo = root / "public" / "brand" / "likenoother-logo-white.png"

PAGE_W, PAGE_H = A4
cream = colors.HexColor('#F5F2EA')
ink = colors.HexColor('#171717')
red = colors.HexColor('#B21F35')
grey = colors.HexColor('#5E5B55')

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyLetter', parent=styles['BodyText'], fontName='Helvetica', fontSize=10.5, leading=16, textColor=ink, spaceAfter=10))
styles.add(ParagraphStyle(name='Small', parent=styles['BodyText'], fontName='Helvetica', fontSize=8.8, leading=12, textColor=grey))
styles.add(ParagraphStyle(name='SectionLabel', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=8.5, leading=11, textColor=red, tracking=1.0, spaceBefore=7, spaceAfter=5))
styles.add(ParagraphStyle(name='Subject', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=12, leading=16, textColor=ink, spaceAfter=14))
styles.add(ParagraphStyle(name='HeaderName', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=15, leading=17, textColor=ink, spaceAfter=3))
styles.add(ParagraphStyle(name='HeaderMeta', parent=styles['BodyText'], fontName='Helvetica', fontSize=8.7, leading=12, textColor=grey))

class LetterheadDoc(SimpleDocTemplate):
    def afterPage(self):
        canvas = self.canv
        canvas.saveState()
        canvas.setStrokeColor(ink)
        canvas.setLineWidth(0.7)
        canvas.line(self.leftMargin, 18*mm, PAGE_W-self.rightMargin, 18*mm)
        canvas.setFont('Helvetica', 7.5)
        canvas.setFillColor(grey)
        canvas.drawString(self.leftMargin, 11.5*mm, 'LIKE NO OTHER  /  BANGKOK')
        canvas.drawRightString(PAGE_W-self.rightMargin, 11.5*mm, 'Official declaration')
        canvas.restoreState()


doc = LetterheadDoc(str(out), pagesize=A4, rightMargin=22*mm, leftMargin=22*mm, topMargin=20*mm, bottomMargin=27*mm)
story = []

logo_img = Image(str(logo), width=27*mm, height=27*mm)
header_right = [
    Paragraph('LIKE NO OTHER', styles['HeaderName']),
    Paragraph('Design studio and creative business', styles['HeaderMeta']),
    Spacer(1, 2),
    Paragraph('40/8 Indramara 8, Samsennai, Phaya Thai, Bangkok 10400, Thailand', styles['HeaderMeta']),
    Paragraph('+66 0954914149', styles['HeaderMeta']),
]
header = Table([[logo_img, header_right]], colWidths=[32*mm, 130*mm], hAlign='LEFT')
header.setStyle(TableStyle([
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('LEFTPADDING', (0,0), (-1,-1), 0),
    ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ('TOPPADDING', (0,0), (-1,-1), 0),
    ('BOTTOMPADDING', (0,0), (-1,-1), 0),
]))
story += [header, Spacer(1, 8*mm)]

rule = Table([['']], colWidths=[166*mm], rowHeights=[1.2])
rule.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), ink), ('LINEBELOW', (0,0), (-1,-1), 0, ink)]))
story += [rule, Spacer(1, 10*mm)]

story += [Paragraph('3 October 2026', styles['Small']), Spacer(1, 7*mm)]
story += [Paragraph('To whom it may concern,', styles['BodyLetter'])]
story += [Paragraph('Subject: Request to restore admin access to the Like No Other Facebook Page', styles['Subject'])]

story += [Paragraph('I, <b>Arthit Suchat</b>, bearer of National ID number <b>1103900192593</b>, am the rightful owner of the Facebook Page <b>Like No Other</b> (Page ID: <b>61585215553742</b>).', styles['BodyLetter'])]
story += [Paragraph('My father, <b>Anurak Suchat</b>, is the sole administrator of the Page and is currently unable to access his account. I am therefore requesting that I, <b>Arthit Suchat</b>, be added as an administrator so that I may manage the Page on his behalf.', styles['BodyLetter'])]
story += [Paragraph('I respectfully request that my profile be granted admin access to the Page. I am the original owner and have full authority to manage the Page and its business activities.', styles['BodyLetter'])]

story += [Paragraph('Account and Page details', styles['SectionLabel'])]
details = [
    ['Profile to be added', 'https://www.facebook.com/arthit.suchat.9'],
    ['Page', 'Like No Other'],
    ['Page ID', '61585215553742'],
    ['Email', 'arthit.suchat@gmail.com'],
]
table = Table(details, colWidths=[43*mm, 123*mm], hAlign='LEFT')
table.setStyle(TableStyle([
    ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
    ('FONTNAME', (1,0), (1,-1), 'Helvetica'),
    ('FONTSIZE', (0,0), (-1,-1), 9.5),
    ('TEXTCOLOR', (0,0), (-1,-1), ink),
    ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#EEEAE0')),
    ('GRID', (0,0), (-1,-1), 0.35, colors.HexColor('#C9C3B7')),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('LEFTPADDING', (0,0), (-1,-1), 8),
    ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ('TOPPADDING', (0,0), (-1,-1), 7),
    ('BOTTOMPADDING', (0,0), (-1,-1), 7),
]))
story += [table, Spacer(1, 8*mm)]

story += [Paragraph('Declaration', styles['SectionLabel'])]
story += [Paragraph('I declare under penalty of perjury that the information provided in this letter is true and accurate to the best of my knowledge.', styles['BodyLetter'])]
story += [Spacer(1, 5*mm)]

sig_box = Table([
    [Paragraph('<b>Signature</b>', styles['Small']), ''],
    ['', ''],
    [Paragraph('Arthit Suchat', styles['Small']), Paragraph('Date: 3 October 2026', styles['Small'])],
], colWidths=[82*mm, 84*mm], rowHeights=[7*mm, 19*mm, 7*mm], hAlign='LEFT')
sig_box.setStyle(TableStyle([
    ('BOX', (0,0), (-1,-1), 0.6, colors.HexColor('#9D978B')),
    ('LINEBELOW', (0,1), (-1,1), 0.45, colors.HexColor('#9D978B')),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ('LEFTPADDING', (0,0), (-1,-1), 9),
    ('RIGHTPADDING', (0,0), (-1,-1), 9),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
]))
story += [sig_box]

doc.build(story)
print(out)
