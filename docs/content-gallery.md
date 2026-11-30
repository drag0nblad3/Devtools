# Offline procedural content comparison

renderContentGallery builds a self-contained static HTML review document from explicit named cards, optional seed/hash/metrics and bounded grid or RGB preview records. Grid previews render exact merged cell regions in caller-selected hex colors; RGB previews encode existing pixel bytes as PNG. Text is escaped, no supplied HTML, external paths, network resources or scripts are embedded, and a byte cap bounds the document. Input raster/region processing is synchronous. This is not a live designer UI, 3D render, aesthetic scoring or automatic publication. Open the generated local file in a browser.

The example CLI consumes the existing curated procedural-example portfolio and adds generated material previews (albedo, normal, ORM and wear), using actual data rather than illustrative mockups.

    node bin/procedural-example.mjs portfolio 17 /tmp/portfolio.json
    node bin/procedural-gallery.mjs /tmp/portfolio.json /tmp/gallery.html

Output must not exist. The example accepts only its synthetic portfolio schema, not arbitrary game content. Consumers can call renderContentGallery directly for their own bounded preview records and compare multiple generation settings. Tests cover exact HTML byte count, PNG encoding, escaped labels and budget/invalid input rejection. No rendered visual-quality claim.

The CLI integration test creates a curated portfolio and actual standalone gallery in a temporary directory, verifies byte count and embedded previews, and rejects overwriting existing output.
