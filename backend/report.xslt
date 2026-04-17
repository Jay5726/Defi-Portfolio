<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" indent="yes"/>

  <xsl:template match="/portfolio">
    <div class="report-wrapper">
      <div style="border-bottom: 2px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 20px;">
        <h1 style="margin: 0;">Official Tax Report: Capital Gains Ledger</h1>
        <p style="color: #64748b; margin-top: 5px;">Tax Year: <xsl:value-of select="/portfolio/@year"/> | Currency: USD</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Record ID</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Action</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Asset</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Amount</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Execution Price</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Network Fee</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #334155;">Date Settled</th>
          </tr>
        </thead>
        <tbody>
          <xsl:for-each select="trade">
            <tr>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace; color: #0f172a;"><xsl:value-of select="id"/></td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">
                <xsl:choose>
                  <xsl:when test="type = 'Buy'">
                    <span style="color: #16a34a;"><xsl:value-of select="type"/></span>
                  </xsl:when>
                  <xsl:when test="type = 'Sell'">
                    <span style="color: #dc2626;"><xsl:value-of select="type"/></span>
                  </xsl:when>
                  <xsl:otherwise>
                    <span style="color: #2563eb;"><xsl:value-of select="type"/></span>
                  </xsl:otherwise>
                </xsl:choose>
              </td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;"><xsl:value-of select="asset"/></td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;"><xsl:value-of select="amount"/></td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">$<xsl:value-of select="price"/></td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">$<xsl:value-of select="fee"/></td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; color: #475569;"><xsl:value-of select="date"/></td>
            </tr>
          </xsl:for-each>
        </tbody>
      </table>
      
      <div style="margin-top: 20px; font-size: 0.9em; color: #64748b; text-align: right;">
        <p>Generated automatically via secure XSLT transformation pipeline.</p>
      </div>
    </div>
  </xsl:template>
</xsl:stylesheet>
