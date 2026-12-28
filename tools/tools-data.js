/* 数据与格式 */
(function () {
  const { el, row, btns, btn, note, table, textField, selectField, area, outArea, copyBtn, convert, download, flash } = TT;

  /* ---------- 三个第三方库已拆成独立文件（1224c） ----------
     jsQR 251KB / omggif 31KB / pdf-lib 513KB 原来就内联在下面这个位置，
     合计占本文件 74%，但只有「二维码识别」「GIF 制作」「PDF 工具箱」三个工具用得到。
     现在改为用到才加载（core.js 里的 TT.lib）：
       lib-jsqr.js  → window.jsQR
       lib-gif.js   → window.GifWriter / window.GifReader
       lib-pdf.js   → window.PDFLib
     单文件离线版（offline.html）仍然是全量内联，断网也不缺件。 */

  /* ---------- 二维码编码核心 ----------
     qrcode-generator v2.0.4，作者 Kazuhiko Arase，MIT 许可，原样内联以便离线使用。
     只用到 qrcode(typeNumber, ecc) / addData / make / getModuleCount / isDark。 */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  /* ---------- YAML 迷你解析 / 输出（够用就行） ---------- */
  function yamlParse(text) {
    const items = [];
    text.replace(/\t/g, '  ').split(/\r?\n/).forEach(line => {
      if (!line.trim() || /^\s*#/.test(line)) return;
      const indent = line.match(/^ */)[0].length;
      items.push({ indent, text: line.trim() });
    });
    let i = 0;

    function scalar(v) {
      v = v.trim();
      if (/^".*"$/.test(v) || /^'.*'$/.test(v)) return v.slice(1, -1).replace(/\\n/g, '\n');
      if (v === 'true' || v === 'yes') return true;
      if (v === 'false' || v === 'no') return false;
      if (v === 'null' || v === '~' || v === '') return null;
      if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
      if (/^\[.*\]$/.test(v)) {
        const inner = v.slice(1, -1).trim();
        return inner ? inner.split(',').map(x => scalar(x)) : [];
      }
      if (/^\{.*\}$/.test(v)) {
        const obj = {};
        v.slice(1, -1).split(',').forEach(kv => {
          const p = kv.split(':');
          if (p.length >= 2) obj[p[0].trim().replace(/^["']|["']$/g, '')] = scalar(p.slice(1).join(':'));
        });
        return obj;
      }
      return v;
    }

    function block(indent) {
      if (!items[i] || items[i].indent < indent) return null;
      if (items[i].text.startsWith('- ') || items[i].text === '-') {
        const arr = [];
        while (items[i] && items[i].indent === indent && (items[i].text.startsWith('- ') || items[i].text === '-')) {
          const rest = items[i].text.replace(/^-\s?/, '');
          if (!rest) {
            i++;
            arr.push(items[i] && items[i].indent > indent ? block(items[i].indent) : null);
          } else if (/^[^:]+:\s*/.test(rest) || /:$/.test(rest)) {
            items[i] = { indent: indent + 2, text: rest };
            arr.push(block(indent + 2));
          } else {
            arr.push(scalar(rest));
            i++;
          }
        }
        return arr;
      }
      const obj = {};
      while (items[i] && items[i].indent === indent) {
        const m = items[i].text.match(/^("[^"]+"|'[^']+'|[^:]+):\s?(.*)$/);
        if (!m) { i++; continue; }
        const key = m[1].replace(/^["']|["']$/g, '').trim();
        const val = m[2];
        i++;
        if (val === '' || val === '|' || val === '>') {
          if (val === '' ) obj[key] = (items[i] && items[i].indent > indent) ? block(items[i].indent) : null;
          else {
            const parts = [];
            while (items[i] && items[i].indent > indent) { parts.push(items[i].text); i++; }
            obj[key] = parts.join(val === '|' ? '\n' : ' ');
          }
        } else obj[key] = scalar(val);
      }
      return obj;
    }
    return block(items.length ? items[0].indent : 0);
  }

  function yamlDump(v, ind) {
    ind = ind || 0;
    const pad = '  '.repeat(ind);
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'string') {
      if (v === '' || /[:#\-\n{}[\]]/.test(v) || /^\s|\s$/.test(v)) return JSON.stringify(v);
      return v;
    }
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '\n' + v.map(x => {
        const d = yamlDump(x, ind + 1);
        return pad + '- ' + d.replace(/^\n\s{2}/, '');
      }).join('\n');
    }
    if (typeof v === 'object') {
      const keys = Object.keys(v);
      if (!keys.length) return '{}';
      return '\n' + keys.map(k => {
        const d = yamlDump(v[k], ind + 1);
        return pad + k + ':' + (d.startsWith('\n') ? d : ' ' + d);
      }).join('\n');
    }
    return String(v);
  }

  /* ---------- TOML 迷你解析 / 输出 ---------- */
  function tomlParse(text) {
    const root = {};
    let cur = root;
    text.split(/\r?\n/).forEach(raw => {
      const line = raw.replace(/\s+#.*$/, '').trim();
      if (!line) return;
      const sec = line.match(/^\[([^\]]+)\]$/);
      if (sec) {
        cur = root;
        sec[1].split('.').forEach(p => {
          p = p.trim().replace(/^["']|["']$/g, '');
          if (!cur[p]) cur[p] = {};
          cur = cur[p];
        });
        return;
      }
      const kv = line.match(/^("[^"]+"|'[^']+'|[^=]+)\s*=\s*(.+)$/);
      if (!kv) return;
      const key = kv[1].trim().replace(/^["']|["']$/g, '');
      let val = kv[2].trim();
      if (/^".*"$/.test(val)) val = val.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
      else if (val === 'true' || val === 'false') val = val === 'true';
      else if (/^-?\d+$/.test(val)) val = parseInt(val, 10);
      else if (/^-?\d+\.\d+$/.test(val)) val = parseFloat(val);
      else if (/^\[.*\]$/.test(val)) {
        const inner = val.slice(1, -1).trim();
        val = inner ? inner.split(',').map(x => x.trim().replace(/^"|"$/g, '')) : [];
      }
      cur[key] = val;
    });
    return root;
  }

  function tomlDump(obj) {
    const scalars = [];
    const tables = [];
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) tables.push(k);
      else scalars.push(k);
    });
    let out = scalars.map(k => {
      const v = obj[k];
      if (typeof v === 'string') return k + ' = "' + v.replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
      if (Array.isArray(v)) return k + ' = [' + v.map(x => typeof x === 'string' ? '"' + x + '"' : x).join(', ') + ']';
      return k + ' = ' + v;
    }).join('\n');
    tables.forEach(k => {
      const body = tomlDump(obj[k]).split('\n').map(l => l ? '  ' + l : l).join('\n');
      out += (out ? '\n\n' : '') + '[' + k + ']\n' + body;
    });
    return out.trim();
  }

  /* ---------- CFG / INI 迷你解析（配置文件 → 对象） ----------
     真实世界的 .cfg 混着四种写法，这里都要认：
       ① 段式       [Server] / host = 0.0.0.0
       ② 扁平       language en        （中间是空格，没有等号）
       ③ 指令式     bind "w" "+forward"（游戏 cfg 那种，值带引号）
       ④ 重复键     addons = a / addons = b  → 数组
     三条安全规则，都是从真文件里踩出来的：
       - `#` 和 `//` 只在**行首**算注释。`color = #ff0000`、`url = http://a//b`
         里的 `#`、`//` 必须留在值里，否则值被啃掉半截还不报错。
       - `;` 可以在行尾，但只在引号外、且前面是空白时才算注释。
       - 引号里**只解 \\" 和 \\\\**，其余反斜杠原样留着。
         把 \\t \\n 也当转义的话，`cert = "C:\\temp\\a.pem"` 会被改成真 tab，路径就废了。 */
  function cfgParse(text, opt) {
    const o = Object.assign({ typed: true, dup: 'array', dots: true }, opt || {});
    const root = {};
    const warns = [];
    let cur = root, curPath = '';

    /* 去掉行尾注释：引号外、且前面是空白的 `;` 才切；行首 `#` `//` 整行算注释 */
    function stripComment(s) {
      let q = null;
      for (let k = 0; k < s.length; k++) {
        const ch = s[k];
        if (q) {
          if (ch === '\\') { k++; continue; }
          if (ch === q) q = null;
          continue;
        }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if (k === 0 && (ch === '#' || (ch === '/' && s[1] === '/'))) return '';
        if (ch === ';' && (k === 0 || /\s/.test(s[k - 1]))) return s.slice(0, k);
      }
      return s;
    }

    /* 找键值分隔：引号外的第一个 `=`，其次 `:`，最后空白。
       先 `=` 后 `:` 是为了 `url = http://host:8080` 不被 `:` 抢先切开。 */
    function splitKV(t) {
      let q = null, eq = -1, co = -1;
      for (let k = 0; k < t.length; k++) {
        const ch = t[k];
        if (q) {
          if (ch === '\\') { k++; continue; }
          if (ch === q) q = null;
          continue;
        }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if (ch === '=' && eq < 0) eq = k;
        else if (ch === ':' && co < 0) co = k;
      }
      if (eq >= 0) return [t.slice(0, eq), t.slice(eq + 1)];
      if (co >= 0) return [t.slice(0, co), t.slice(co + 1)];
      const sp = t.search(/\s/);
      if (sp > 0) return [t.slice(0, sp), t.slice(sp + 1)];
      return [t, null];   /* 只有键没有值：开关项 */
    }

    function cast(v) {
      const s = v.trim();
      if (!s) return '';
      if (s.length >= 2) {
        const q = s[0];
        if ((q === '"' || q === "'") && s[s.length - 1] === q) {
          const inner = s.slice(1, -1);
          /* 只解 \" \\，其他反斜杠保留（Windows 路径里 \t \n 是目录名不是控制符） */
          return q === '"' ? inner.replace(/\\(["\\])/g, '$1') : inner;
        }
      }
      if (!o.typed) return s;
      const low = s.toLowerCase();
      if (low === 'true' || low === 'yes' || low === 'on') return true;
      if (low === 'false' || low === 'no' || low === 'off') return false;
      if (low === 'null' || low === 'none' || low === 'nil') return null;
      /* 数字要严：前导零（0012）、+86、0x1F 一律留字符串，这些多是编号不是数量 */
      if (/^-?(0|[1-9]\d*)$/.test(s)) return Number(s);
      if (/^-?(0|[1-9]\d*)\.\d+$/.test(s)) return Number(s);
      if (/^-?(0|[1-9]\d*)(\.\d+)?[eE][-+]?\d+$/.test(s)) return Number(s);
      return s;
    }

    const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
    let i = 0;
    while (i < lines.length) {
      const ln = i + 1;
      let raw = lines[i++];
      /* 续行：行尾反斜杠接下一行（`\` 结尾的路径属于极小概率，认了） */
      while (/\\[ \t]*$/.test(raw) && i < lines.length) {
        raw = raw.replace(/\\[ \t]*$/, '') + ' ' + lines[i++].trim();
      }
      const t = stripComment(raw).trim();
      if (!t) continue;

      const sec = t.match(/^\[([^\]]*)\]$/);
      if (sec) {
        const name = sec[1].trim();
        if (!name) { warns.push('第 ' + ln + ' 行：空段名 [ ]，跳过'); continue; }
        const parts = o.dots ? name.split(/[./]/).map(x => x.trim()).filter(Boolean) : [name];
        cur = root;
        for (const p of parts) {
          if (cur[p] == null) cur[p] = {};
          else if (typeof cur[p] !== 'object' || Array.isArray(cur[p])) {
            warns.push('第 ' + ln + ' 行：段 [' + name + '] 的 ' + p + ' 已经是普通值，改建成对象');
            cur[p] = {};
          }
          cur = cur[p];
        }
        curPath = parts.join('.');
        continue;
      }

      const kv = splitKV(t);
      const key = kv[0].trim();
      if (!key) { warns.push('第 ' + ln + ' 行：键是空的，跳过'); continue; }
      let val;
      if (kv[1] == null) {
        val = true;   /* 裸指令当开关为 true */
        warns.push('第 ' + ln + ' 行：「' + key + '」没有值，按 true 处理');
      } else {
        val = cast(kv[1]);
        if (o.typed && o.list && typeof val === 'string' && val.indexOf(',') > 0) {
          val = val.split(',').map(x => cast(x));
        }
      }
      if (Object.prototype.hasOwnProperty.call(cur, key)) {
        if (o.dup === 'array') {
          if (Array.isArray(cur[key])) cur[key].push(val);
          else { cur[key] = [cur[key], val]; warns.push('第 ' + ln + ' 行：' + (curPath ? '[' + curPath + '] 下 ' : '') + '「' + key + '」重复出现，合成数组'); }
        } else {
          cur[key] = val;
          warns.push('第 ' + ln + ' 行：' + (curPath ? '[' + curPath + '] 下 ' : '') + '「' + key + '」重复出现，只留最后一个');
        }
      } else {
        cur[key] = val;
      }
    }
    return { obj: root, warns };
  }

  /* 对象 → CFG。顺序很重要：顶层标量必须写在第一个 [段] 之前，
     否则读回去会挂到错误的段下面（这是 INI 的结构性坑，不是排版问题）。 */
  function cfgDump(obj, opt) {
    const o = Object.assign({ dot: '.', quote: true }, opt || {});
    const lines = [];
    const fmt = (v) => {
      if (v === null || v === undefined) return '';
      if (typeof v === 'boolean') return v ? 'true' : 'false';
      if (typeof v === 'number') return String(v);
      if (typeof v === 'object') return JSON.stringify(v);
      const s = String(v);
      /* 空串、含空白或 = ; # " [ ] 的要加引号；纯数字串也加，
         否则 "0012" 这种字符串读回去会被当成数字 12，前导零就没了 */
      return (s === '' || /[\s"'=;#\[\]]/.test(s) || /^-?\d+$/.test(s)) ? JSON.stringify(s) : s;
    };
    function walk(node, path) {
      const scalars = [], tables = [];
      Object.keys(node).forEach(k => {
        const v = node[k];
        if (v && typeof v === 'object' && !Array.isArray(v)) tables.push(k);
        else scalars.push(k);
      });
      scalars.forEach(k => {
        const v = node[k];
        if (Array.isArray(v)) v.forEach(x => lines.push(k + ' = ' + fmt(x)));
        else lines.push(k + ' = ' + fmt(v));
      });
      tables.forEach(k => {
        const sub = path ? path + o.dot + k : k;
        lines.push('[' + sub + ']');
        walk(node[k], sub);
      });
    }
    walk(obj, '');
    return lines.join('\n') + '\n';
  }

  /* ---------- CSV ---------- */
  function csvParse(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c === '\r') {}
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  function csvDump(rows) {
    return rows.map(r => r.map(c => {
      const s = c == null ? '' : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\n');
  }

  /* ---------- XML ---------- */
  function xmlFormat(text, indentUnit) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML 语法有错，没法格式化');
    const unit = indentUnit || '  ';
    function walk(node, depth) {
      const pad = unit.repeat(depth);
      const kids = [...node.childNodes].filter(n => n.nodeType !== 3 || n.textContent.trim());
      const attrs = [...node.attributes].map(a => ' ' + a.name + '="' + a.value + '"').join('');
      if (!kids.length) return pad + '<' + node.tagName + attrs + '/>';
      if (kids.length === 1 && kids[0].nodeType === 3) {
        return pad + '<' + node.tagName + attrs + '>' + kids[0].textContent.trim() + '</' + node.tagName + '>';
      }
      return pad + '<' + node.tagName + attrs + '>\n' + kids.map(k => k.nodeType === 3 ? unit.repeat(depth + 1) + k.textContent.trim() : walk(k, depth + 1)).join('\n') + '\n' + pad + '</' + node.tagName + '>';
    }
    return [...doc.childNodes].filter(n => n.nodeType === 1).map(n => walk(n, 0)).join('\n');
  }

  function xmlToJson(node) {
    const obj = {};
    if (node.attributes.length) [...node.attributes].forEach(a => { obj['@' + a.name] = a.value; });
    const kids = [...node.childNodes].filter(n => n.nodeType === 1);
    const text = [...node.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!kids.length) {
      if (text) return Object.keys(obj).length ? Object.assign(obj, { '#text': text }) : text;
      return Object.keys(obj).length ? obj : '';
    }
    const groups = {};
    kids.forEach(k => { (groups[k.tagName] = groups[k.tagName] || []).push(xmlToJson(k)); });
    Object.keys(groups).forEach(k => {
      obj[k] = groups[k].length === 1 ? groups[k][0] : groups[k];
    });
    return obj;
  }

  /* ---------- Markdown 迷你转换 ---------- */
  function mdToHtml(md) {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(md);
    html = html.replace(/```([\s\S]*?)```/g, (m, code) => '<pre><code>' + code.trim() + '</code></pre>');
    html = html.replace(/^###### (.*)$/gm, '<h6>$1</h6>')
      .replace(/^##### (.*)$/gm, '<h5>$1</h5>')
      .replace(/^#### (.*)$/gm, '<h4>$1</h4>')
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>');
    html = html.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">');
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/^(\s*)[-*] (.*)$/gm, '$1<li>$2</li>');
    html = html.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>');
    html = html.split(/\n{2,}/).map(b => {
      const t = b.trim();
      if (!t || /^<(h\d|ul|pre|blockquote)/.test(t)) return t;
      return '<p>' + t.replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
    return html;
  }

  function htmlToMd(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    function walk(node) {
      if (node.nodeType === 3) return node.textContent;
      if (node.nodeType !== 1) return '';
      const inner = [...node.childNodes].map(walk).join('');
      switch (node.tagName) {
        case 'H1': return '\n# ' + inner + '\n';
        case 'H2': return '\n## ' + inner + '\n';
        case 'H3': return '\n### ' + inner + '\n';
        case 'H4': return '\n#### ' + inner + '\n';
        case 'STRONG': case 'B': return '**' + inner + '**';
        case 'EM': case 'I': return '*' + inner + '*';
        case 'CODE': return '`' + inner + '`';
        case 'PRE': return '\n```\n' + inner.trim() + '\n```\n';
        case 'A': return '[' + inner + '](' + node.getAttribute('href') + ')';
        case 'IMG': return '![' + (node.getAttribute('alt') || '') + '](' + node.getAttribute('src') + ')';
        case 'LI': return '\n- ' + inner.trim();
        case 'BR': return '  \n';
        case 'P': case 'DIV': return '\n' + inner + '\n';
        case 'BLOCKQUOTE': return '\n> ' + inner.trim() + '\n';
        default: return inner;
      }
    }
    return walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- SQL 粗格式化 ---------- */
  function sqlFormat(sql) {
    const KEY = ['select', 'from', 'where', 'and', 'or', 'left join', 'right join', 'inner join', 'join',
      'group by', 'order by', 'having', 'limit', 'offset', 'union', 'insert into', 'update', 'delete from', 'values', 'set'];
    let s = sql.replace(/\s+/g, ' ').trim();
    KEY.forEach(k => {
      const re = new RegExp('\\b' + k.replace(/ /g, '\\s+') + '\\b', 'gi');
      s = s.replace(re, '\n' + k.toUpperCase());
    });
    s = s.replace(/\n\s*\n/g, '\n').replace(/^\n/, '');
    s = s.replace(/,\s*/g, ',\n  ');
    return s;
  }

  /* ---------- Cron 说明 ---------- */
  function describeCron(expr) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length < 5) throw new Error('至少要 5 段：分 时 日 月 周');
    const [min, hour, dom, mon, dow] = parts;
    const desc = (v, unit, names) => {
      if (v === '*') return '每' + unit;
      if (/^\*\/(\d+)$/.test(v)) return '每 ' + RegExp.$1 + unit;
      if (/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(v)) return '第 ' + v + ' ' + unit;
      return v;
    };
    const lines = [
      ['分钟', min, desc(min, '分钟')],
      ['小时', hour, desc(hour, '小时')],
      ['日', dom, dom === '*' ? '每天' : '每月第 ' + dom + ' 天'],
      ['月', mon, mon === '*' ? '每月' : mon + ' 月'],
      ['星期', dow, dow === '*' ? '每天' : '周 ' + dow]
    ];
    return lines;
  }

  function nextRuns(expr, count) {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return [];
    const [m, h, dom, mon, dow] = parts;
    const ok = (v, val) => {
      if (v === '*') return true;
      return v.split(',').some(seg => {
        if (/^\*\/(\d+)$/.test(seg)) return val % parseInt(RegExp.$1, 10) === 0;
        if (/^(\d+)-(\d+)$/.test(seg)) return val >= +RegExp.$1 && val <= +RegExp.$2;
        return parseInt(seg, 10) === val;
      });
    };
    const res = [];
    let t = new Date();
    t.setSeconds(0, 0);
    t = new Date(t.getTime() + 60000);
    for (let i = 0; i < 200000 && res.length < count; i++) {
      if (ok(m, t.getMinutes()) && ok(h, t.getHours()) && ok(dom, t.getDate()) &&
          ok(mon, t.getMonth() + 1) && ok(dow, t.getDay())) {
        res.push(new Date(t));
      }
      t = new Date(t.getTime() + 60000);
    }
    return res;
  }

  /* ---------- 公共：球面距离 / 球面面积 / 二进制下载 ---------- */
  const D2R = Math.PI / 180;
  const R_EARTH = 6378137;

  function havDist(lon1, lat1, lon2, lat2) {
    const dLat = (lat2 - lat1) * D2R, dLon = (lon2 - lon1) * D2R;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLon / 2) ** 2;
    return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function sphArea(pts) {
    let s = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const j = (i + 1) % n;
      s += (pts[j].lon - pts[i].lon) * D2R * (2 + Math.sin(pts[i].lat * D2R) + Math.sin(pts[j].lat * D2R));
    }
    return Math.abs(s * R_EARTH * R_EARTH / 2);
  }

  function saveBlob(name, u8, mime) {
    const blob = u8 instanceof Blob ? u8 : new Blob([u8], { type: mime || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- KML / GPX ---------- */
  function coordsOf(node) {
    const nodes = node.getElementsByTagName('coordinates');
    if (!nodes.length) return [];
    return nodes[0].textContent.trim().split(/\s+/).filter(Boolean).map(tok => {
      const v = tok.split(',').map(Number);
      return { lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 };
    }).filter(p => isFinite(p.lon) && isFinite(p.lat));
  }

  function parseKML(txt) {
    const doc = new DOMParser().parseFromString(txt, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 解析失败，可能不是完整的 KML');
    const feats = [];
    const pms = [...doc.getElementsByTagName('Placemark')];
    pms.forEach(pm => {
      const nm = (pm.getElementsByTagName('name')[0] || {}).textContent || '未命名';
      const polys = [...pm.getElementsByTagName('Polygon')];
      polys.forEach(pg => {
        const rings = [...pg.getElementsByTagName('LinearRing')].map(coordsOf).filter(r => r.length >= 3);
        if (rings.length) feats.push({ kind: 'polygon', name: nm, rings: rings });
      });
      [...pm.getElementsByTagName('LineString')].forEach(ln => {
        const pts = coordsOf(ln);
        if (pts.length) feats.push({ kind: 'line', name: nm, pts: pts });
      });
      [...pm.getElementsByTagName('Point')].forEach(pt => {
        const pts = coordsOf(pt);
        if (pts.length) feats.push({ kind: 'point', name: nm, pts: pts });
      });
    });
    /* 有 Track（gx:Track）也一起收：轨迹点写在 <gx:coord> 里，空格分隔 */
    [...doc.getElementsByTagName('Track')].forEach(tr => {
      const pts = [...tr.getElementsByTagName('coord')].map(c => {
        const v = c.textContent.trim().split(/\s+/).map(Number);
        return { lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 };
      }).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: 'Track', pts: pts });
    });
    return feats;
  }

  function parseGPX(txt) {
    const doc = new DOMParser().parseFromString(txt, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 解析失败，可能不是完整的 GPX');
    const pick = n => ({ lon: +n.getAttribute('lon'), lat: +n.getAttribute('lat'), alt: +(n.getElementsByTagName('ele')[0] || {}).textContent || 0 });
    const feats = [];
    [...doc.getElementsByTagName('wpt')].forEach(w => {
      const p = pick(w);
      if (isFinite(p.lon)) feats.push({ kind: 'point', name: (w.getElementsByTagName('name')[0] || {}).textContent || '航点', pts: [p] });
    });
    [...doc.getElementsByTagName('trk')].forEach(tk => {
      const pts = [...tk.getElementsByTagName('trkpt')].map(pick).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: (tk.getElementsByTagName('name')[0] || {}).textContent || '轨迹', pts: pts });
    });
    [...doc.getElementsByTagName('rte')].forEach(rt => {
      const pts = [...rt.getElementsByTagName('rtept')].map(pick).filter(p => isFinite(p.lon));
      if (pts.length) feats.push({ kind: 'line', name: (rt.getElementsByTagName('name')[0] || {}).textContent || '路线', pts: pts });
    });
    return feats;
  }

  function featsPoints(feats) {
    const out = [];
    feats.forEach(f => {
      if (f.kind === 'polygon') f.rings.forEach((r, ri) => r.forEach((p, i) => out.push({ ...p, name: f.name + (ri ? '-内' + ri : '') + '-' + (i + 1) })));
      else f.pts.forEach((p, i) => out.push({ ...p, name: f.kind === 'point' ? f.name : f.name + '-' + (i + 1) }));
    });
    return out;
  }

  function kmlText(name, kind, pts) {
    const co = pts.map(p => p.lon + ',' + p.lat + ',' + (p.alt || 0)).join(' ');
    let geom = '<Point><coordinates>' + co + '</coordinates></Point>';
    if (kind === 'line') geom = '<LineString><tessellate>1</tessellate><coordinates>' + co + '</coordinates></LineString>';
    if (kind === 'polygon') geom = '<Polygon><outerBoundaryIs><LinearRing><coordinates>' + co + '</coordinates></LinearRing></outerBoundaryIs></Polygon>';
    return '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>\n'
      + '  <name>' + name + '</name>\n'
      + '  <Placemark><name>' + name + '</name>' + geom + '</Placemark>\n'
      + '</Document></kml>\n';
  }

  function gpxText(name, kind, pts) {
    const head = '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<gpx version="1.1" creator="小网页集工具箱" xmlns="http://www.topografix.com/GPX/1/1">\n';
    if (kind === 'point') {
      return head + pts.map(p => '  <wpt lat="' + p.lat + '" lon="' + p.lon + '"><ele>' + (p.alt || 0) + '</ele><name>' + (p.name || name) + '</name></wpt>').join('\n') + '\n</gpx>\n';
    }
    return head + '  <trk><name>' + name + '</name><trkseg>\n'
      + pts.map(p => '    <trkpt lat="' + p.lat + '" lon="' + p.lon + '"><ele>' + (p.alt || 0) + '</ele></trkpt>').join('\n')
      + '\n  </trkseg></trk>\n</gpx>\n';
  }

  function kmlUI(root) {
    const mode = selectField('做什么', [
      { value: 'in', label: '导入 KML / GPX，解析成坐标' },
      { value: 'out', label: '坐标 → 生成 KML / GPX' }
    ], 'in');

    /* --- 导入 --- */
    const src = area('KML / GPX 内容（粘进来，或点下面选文件）', '<?xml version="1.0"?><kml …', 8);
    const file = el('input');
    file.type = 'file';
    file.accept = '.kml,.gpx,.xml,text/xml,application/xml';
    const inBox = el('div');
    const txtOut = outArea('解析出的顶点（点名,经度,纬度,标高），可直接粘到「坐标面积与周长」或「坐标系互转」', 8);

    /* --- 生成 --- */
    const genIn = area('顶点（每行：点名,经度,纬度[,标高]）',
      'J1,116.391,39.907,45\nJ2,116.395,39.907,46\nJ3,116.395,39.910,47', 8);
    const fmtSel = selectField('格式', [{ value: 'kml', label: 'KML（Google Earth / 奥维）' }, { value: 'gpx', label: 'GPX（手簿 / 运动手表）' }], 'kml');
    const kindSel = selectField('几何类型', [{ value: 'point', label: '点' }, { value: 'line', label: '线' }, { value: 'polygon', label: '面（自动闭合）' }], 'point');
    const nameIn = textField('图层 / 要素名', '导出点', '导出点');
    const pre = outArea('文件预览', 8);
    const outBox = el('div');

    function runImport() {
      inBox.textContent = '';
      txtOut.ta.value = '';
      const t = src.ta.value.trim();
      if (!t) { inBox.append(note('把 KML / GPX 内容粘进来，或选个文件')); return; }
      let feats;
      try {
        feats = /<gpx[\s>]/i.test(t) ? parseGPX(t) : parseKML(t);
      } catch (e) { inBox.append(note('解析失败：' + e.message)); return; }
      if (!feats.length) { inBox.append(note('这个文件里没找到点 / 线 / 面要素（KML 的 Placemark、GPX 的 wpt/trk）')); return; }

      const rows = feats.map(f => {
        const pts = f.kind === 'polygon' ? f.rings[0] : f.pts;
        let len = '';
        if (f.kind === 'line') {
          let d = 0;
          for (let i = 1; i < pts.length; i++) d += havDist(pts[i - 1].lon, pts[i - 1].lat, pts[i].lon, pts[i].lat);
          len = d >= 1000 ? (d / 1000).toFixed(3) + ' km' : d.toFixed(1) + ' m';
        } else if (f.kind === 'polygon') {
          const a = sphArea(pts);
          len = a >= 1e6 ? (a / 1e6).toFixed(4) + ' km²' : a.toFixed(1) + ' m²';
        }
        return [f.kind === 'point' ? '点' : f.kind === 'line' ? '线' : '面' + (f.rings.length > 1 ? '（含 ' + (f.rings.length - 1) + ' 个内环）' : ''),
          f.name, String(f.kind === 'polygon' ? f.rings.reduce((a, r) => a + r.length, 0) : pts.length), len,
          pts[0] ? pts[0].lon + ', ' + pts[0].lat : ''];
      });
      inBox.append(table(['类型', '名称', '点数', '长度 / 面积', '首点经度, 纬度'], rows, [1, 4]));

      const all = featsPoints(feats);
      txtOut.ta.value = all.map(p => [p.name, p.lon.toFixed(7), p.lat.toFixed(7), (p.alt || 0)].join(',')).join('\n');
      inBox.append(note('共 ' + feats.length + ' 个要素、' + all.length + ' 个顶点。下面是解析出来的点，可以<strong>导出 CSV</strong>，或者<strong>接着生成 KML/GPX</strong>。'));
    }

    function runGen() {
      outBox.textContent = '';
      const pts = [];
      genIn.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.trim();
        if (!s || s[0] === '#') return;
        const t = s.split(/[,\s\t]+/).filter(Boolean);
        /* 点名是可选的（提示就写「点名,经度,纬度[,标高]」）：判首列是不是数，是数就当经度。
           以前用 t.length >= 4 判断，3 列「点名,经度,纬度」会把点名当经度、整行 Number 成 NaN 丢掉，预览空白还不说为什么。 */
        const headIsName = t.length > 1 && !isFinite(Number(t[0]));
        const nm = headIsName ? t[0] : '';
        const v = (headIsName ? t.slice(1) : t).map(Number);
        if (v.length < 2 || !isFinite(v[0]) || !isFinite(v[1])) return;
        pts.push({ name: nm || nameIn.input.value || 'P' + (pts.length + 1), lon: v[0], lat: v[1], alt: isFinite(v[2]) ? v[2] : 0 });
      });
      if (!pts.length) { outBox.append(note('顶点框里还没有能识别的行（每行 经度,纬度[,标高]）')); return; }
      let list = pts;
      if (kindSel.sel.value === 'polygon' && pts.length >= 3) {
        const a = pts[0], b = pts[pts.length - 1];
        if (a.lon !== b.lon || a.lat !== b.lat) list = pts.concat([{ ...a }]);
      }
      const nm = nameIn.input.value || '导出';
      const txt = fmtSel.sel.value === 'kml' ? kmlText(nm, kindSel.sel.value, list) : gpxText(nm, kindSel.sel.value, list);
      pre.ta.value = txt;
    }

    const fileInfo = el('p', 'note');
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      src.ta.value = await f.text();
      fileInfo.textContent = '已读入 ' + f.name + '（' + (f.size / 1024).toFixed(1) + ' KB）';
      runImport();
    });

    const csvBtn = btn('导出 CSV', () => {
      if (!txtOut.ta.value) return;
      const lines = ['点名,经度,纬度,标高'];
      txtOut.ta.value.split('\n').forEach(l => { if (l.trim()) lines.push(l); });
      TT.download('解析顶点.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    }, 'ghost');

    const toGenBtn = btn('拿去做成 KML/GPX', () => {
      if (!txtOut.ta.value) return;
      genIn.ta.value = txtOut.ta.value;
      mode.sel.value = 'out';
      sync();
      runGen();
    }, 'ghost');

    const dlBtn = btn('下载文件', () => {
      if (!pre.ta.value) return;
      const isKml = fmtSel.sel.value === 'kml';
      TT.download((nameIn.input.value || '导出') + (isKml ? '.kml' : '.gpx'), pre.ta.value, isKml ? 'application/vnd.google-earth.kml+xml' : 'application/gpx+xml');
    }, 'primary');

    function sync() {
      const isIn = mode.sel.value === 'in';
      [src, inBox, txtOut, csvBtn, toGenBtn].forEach(n => { n.style.display = isIn ? '' : 'none'; });
      [genIn, fmtSel, kindSel, nameIn, pre, dlBtn].forEach(n => { n.style.display = isIn ? 'none' : ''; });
      file.parentNode.style.display = isIn ? '' : 'none';
      if (isIn) runImport(); else runGen();
    }
    mode.sel.addEventListener('change', sync);
    src.ta.addEventListener('input', runImport);
    genIn.ta.addEventListener('input', runGen);
    [fmtSel.sel, kindSel.sel].forEach(s => s.addEventListener('change', runGen));
    nameIn.input.addEventListener('input', runGen);

    const fileRow = row(file, fileInfo);
    root.append(mode, src, fileRow, btns(csvBtn, toGenBtn), inBox, txtOut,
      el('div', 'sep'), genIn, row(fmtSel, kindSel, nameIn), btns(dlBtn), pre, outBox);
    sync();
  }

  /* ---------- 图片压缩 / 缩放 / DPI ---------- */
  const CRC_TBL = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TBL[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* 往 PNG 里插 pHYs 块写 DPI（ppm = dpi / 0.0254，单位 1=米） */
  function pngWithDPI(u8, dpi) {
    const ppm = Math.round(dpi / 0.0254);
    const ihdrEnd = (() => {
      let p = 8;
      while (p < u8.length - 8) {
        const len = (u8[p] << 24 | u8[p + 1] << 16 | u8[p + 2] << 8 | u8[p + 3]) >>> 0;
        const type = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
        if (type === 'IHDR') return p + 12 + len;
        p += 12 + len;
      }
      return -1;
    })();
    if (ihdrEnd < 0) return u8;
    const data = new Uint8Array(9);
    const dv = new DataView(data.buffer);
    dv.setUint32(0, ppm); dv.setUint32(4, ppm); data[8] = 1;
    const chunk = new Uint8Array(21);
    const cdv = new DataView(chunk.buffer);
    cdv.setUint32(0, 9);
    chunk.set([0x70, 0x48, 0x59, 0x73], 4);          /* pHYs */
    chunk.set(data, 8);
    const crcIn = new Uint8Array(4 + 9);
    crcIn.set([0x70, 0x48, 0x59, 0x73], 0);
    crcIn.set(data, 4);
    cdv.setUint32(17, crc32(crcIn));
    const out = new Uint8Array(u8.length + 21);
    out.set(u8.subarray(0, ihdrEnd), 0);
    out.set(chunk, ihdrEnd);
    out.set(u8.subarray(ihdrEnd), ihdrEnd + 21);
    return out;
  }

  /* 改 JPEG 的 JFIF 密度字段（units=1 表示英寸） */
  function jpegWithDPI(u8, dpi) {
    for (let i = 0; i < u8.length - 16; i++) {
      if (u8[i] === 0xFF && u8[i + 1] === 0xE0 && u8[i + 4] === 0x4A && u8[i + 5] === 0x46 && u8[i + 6] === 0x49 && u8[i + 7] === 0x46) {
        u8[i + 11] = 1;
        u8[i + 12] = dpi >> 8 & 255; u8[i + 13] = dpi & 255;
        u8[i + 14] = dpi >> 8 & 255; u8[i + 15] = dpi & 255;
        return u8;
      }
      if (u8[i] === 0xFF && u8[i + 1] === 0xDA) break;   /* 到扫描数据就别找了 */
    }
    return u8;
  }

  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB';

  function imgResizeUI(root) {
    const pick = el('input');
    pick.type = 'file';
    pick.accept = 'image/*';
    pick.multiple = true;
    const mode = selectField('缩放到', [
      { value: 'long', label: '最长边不超过 N 像素' },
      { value: 'pct', label: '按百分比缩放' },
      { value: 'wh', label: '指定宽 × 高（不保持比例）' }
    ], 'long');
    const val = textField('像素 / 百分比', '1600', '1600', 'number');
    const wIn = textField('宽（像素）', '800', '800', 'number');
    const hIn = textField('高（像素）', '600', '600', 'number');
    const fmtSel = selectField('输出格式', [
      { value: 'keep', label: '跟随原图' },
      { value: 'jpeg', label: 'JPEG（照片首选）' },
      { value: 'webp', label: 'WebP（更小）' },
      { value: 'png', label: 'PNG（要透明时）' }
    ], 'keep');
    const qIn = textField('JPEG / WebP 质量（0.3–1）', '0.85', '0.85', 'number');
    const dpiIn = textField('写入 DPI（打印用，留空不改）', '300', '', 'number');
    const out = el('div');
    const info = el('p', 'note');
    let results = [];

    function targetSize(w, h) {
      const m = mode.sel.value;
      if (m === 'pct') {
        const k = Math.max(0.01, Math.min(10, (parseFloat(val.input.value) || 100) / 100));
        return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
      }
      if (m === 'wh') {
        return [Math.max(1, Math.round(parseFloat(wIn.input.value) || w)), Math.max(1, Math.round(parseFloat(hIn.input.value) || h))];
      }
      const n = parseFloat(val.input.value) || 1600;
      const k = Math.min(1, n / Math.max(w, h));
      return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
    }

    async function process() {
      const files = [...(pick.files || [])];
      results = [];
      out.textContent = '';
      if (!files.length) { info.textContent = '选几张图（可以多选，也可以直接把图拖到这个页面）'; return; }
      info.textContent = '正在处理 ' + files.length + ' 张…';
      for (const f of files) {
        if (!/^image\//.test(f.type)) continue;
        let bmp;
        try { bmp = await createImageBitmap(f); } catch (e) { out.append(note('「' + f.name + '」读不出来：' + e.message)); continue; }
        const [tw, th] = targetSize(bmp.width, bmp.height);
        const cv = document.createElement('canvas');
        cv.width = tw; cv.height = th;
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        if (fmtSel.sel.value === 'jpeg' || (fmtSel.sel.value === 'keep' && /jpe?g/.test(f.type))) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, tw, th);
        }
        ctx.drawImage(bmp, 0, 0, tw, th);
        let mime = f.type || 'image/png';
        if (fmtSel.sel.value === 'jpeg') mime = 'image/jpeg';
        else if (fmtSel.sel.value === 'webp') mime = 'image/webp';
        else if (fmtSel.sel.value === 'png') mime = 'image/png';
        const q = Math.min(1, Math.max(0.3, parseFloat(qIn.input.value) || 0.85));
        const blob = await new Promise(r => cv.toBlob(r, mime, q));
        if (!blob) { out.append(note('「' + f.name + '」编码失败，换个输出格式试试')); continue; }
        let u8 = new Uint8Array(await blob.arrayBuffer());
        const dpi = parseFloat(dpiIn.input.value);
        if (isFinite(dpi) && dpi >= 20) {
          u8 = /png/.test(mime) ? pngWithDPI(u8, dpi) : jpegWithDPI(u8, dpi);
        }
        const ext = /png/.test(mime) ? 'png' : /webp/.test(mime) ? 'webp' : 'jpg';
        const base = f.name.replace(/\.[^.]+$/, '');
        results.push({ name: base + '-' + tw + 'x' + th + '.' + ext, u8: u8, mime: mime, w: tw, h: th, src: f.size, oW: bmp.width, oH: bmp.height });
        bmp.close && bmp.close();
      }
      render();
    }

    function render() {
      out.textContent = '';
      if (!results.length) { info.textContent = ''; return; }
      const total = results.reduce((a, r) => a + r.u8.length, 0);
      const srcTotal = results.reduce((a, r) => a + r.src, 0);
      info.textContent = results.length + ' 张处理完：' + kb(srcTotal) + ' → ' + kb(total)
        + (srcTotal ? '（' + (total <= srcTotal ? '省了 ' : '多了 ') + Math.abs(100 - total / srcTotal * 100).toFixed(1) + '%）' : '');
      const t = table(['文件', '原始尺寸', '输出尺寸', '体积', ''], results.map(r => [r.name, r.oW + '×' + r.oH, r.w + '×' + r.h, kb(r.u8.length), '']), [0]);
      t.querySelectorAll('tbody tr').forEach((tr, i) => {
        const td = tr.lastElementChild;
        const b = btn('下载', () => saveBlob(results[i].name, results[i].u8, results[i].mime), 'ghost');
        b.style.padding = '2px 10px';
        td.append(b);
      });
      out.append(t, btns(btn('全部下载', () => results.forEach((r, i) => setTimeout(() => saveBlob(r.name, r.u8, r.mime), i * 300)), 'primary')));
      out.append(note('全部在浏览器本地解码与重编码，图片不会上传到任何服务器。DPI 是往文件头里写的元数据（PNG 写 pHYs、JPEG 改 JFIF 密度），不改像素。'));
    }

    function syncFields() {
      const m = mode.sel.value;
      val.style.display = m === 'wh' ? 'none' : '';
      [wIn, hIn].forEach(f => { f.style.display = m === 'wh' ? '' : 'none'; });
    }
    mode.sel.addEventListener('change', syncFields);
    pick.addEventListener('change', process);
    [val.input, wIn.input, hIn.input, qIn.input, dpiIn.input].forEach(i => i.addEventListener('change', () => { if (results.length) process(); }));
    fmtSel.sel.addEventListener('change', () => { if (results.length) process(); });

    const dz = el('div', 'drop');
    dz.textContent = '把图片拖到这里，或点上面的「选择图片」';
    ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('on'); }));
    dz.addEventListener('drop', async e => {
      const fs = [...(e.dataTransfer.files || [])];
      if (!fs.length) return;
      /* 拖入的文件塞进 input 拿不到，这里直接处理 */
      pick.files = (() => { const dt = new DataTransfer(); fs.forEach(f => dt.items.add(f)); return dt.files; })();
      process();
    });

    root.append(row(pick), mode, row(val, wIn, hIn), row(fmtSel, qIn, dpiIn), dz, info, out);
    syncFields();
    render();
  }

  /* ---------- 二维码 ---------- */
  function qrUI(root) {
    const src = area('内容（每行生成一张；中文会自动按 UTF-8 编码）',
      'https://web-page.879229764.xyz/tools/index.html\n设备编号 A-01 / 116.391,39.907', 4);
    const ecc = selectField('容错级别', [
      { value: 'L', label: 'L（7%，码最简单）' }, { value: 'M', label: 'M（15%，默认）' },
      { value: 'Q', label: 'Q（25%）' }, { value: 'H', label: 'H（30%，可加 logo）' }
    ], 'M');
    const scaleIn = textField('每格像素', '8', '8', 'number');
    const marginIn = textField('边距（格）', '4', '4', 'number');
    const fgIn = textField('前景色', '#1b1917', '#1b1917');
    const bgIn = textField('背景色', '#ffffff', '#ffffff');
    const out = el('div');
    const info = el('p', 'note');

    function draw(text) {
      const q = qrcode(0, ecc.sel.value);
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      const cell = Math.max(1, Math.min(20, parseInt(scaleIn.input.value, 10) || 8));
      const mg = Math.max(0, Math.min(16, parseInt(marginIn.input.value, 10) || 0));
      const size = (n + mg * 2) * cell;
      const cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bgIn.input.value || '#fff';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = fgIn.input.value || '#000';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (q.isDark(r, c)) ctx.fillRect((c + mg) * cell, (r + mg) * cell, cell, cell);
        }
      }
      return { cv, n, size };
    }

    function run() {
      out.textContent = '';
      const lines = src.ta.value.split(/\r?\n/).map(s => s).filter(s => s.trim() !== '');
      if (!lines.length) { info.textContent = '写点内容，比如一个网址'; return; }
      const wrap = el('div', 'qrs');
      let ok = 0;
      lines.slice(0, 40).forEach((line, i) => {
        const item = el('div', 'qritem');
        try {
          const { cv, n, size } = draw(line);
          cv.style.width = Math.min(220, size) + 'px';
          cv.style.height = 'auto';
          item.append(cv);
          item.append(el('div', 'note', '版本 ' + (Math.floor((n - 21) / 4) + 1) + ' · ' + n + '×' + n + ' 模块 · ' + size + 'px'));
          const rowBtns = el('div', 'btns');
          const nm = 'qr-' + String(i + 1).padStart(2, '0') + '.png';
          rowBtns.append(btn('下载 PNG', () => cv.toBlob(b => saveBlob(nm, b, 'image/png')), 'ghost'));
          const cpBtn = btn('复制内容', () => TT.copyText(line).then(ok2 => flash(cpBtn, ok2 ? '已复制' : '复制失败（手动选中文本复制）')), 'ghost');
          rowBtns.append(cpBtn);
          item.append(rowBtns);
          ok++;
        } catch (e) {
          item.append(note('这行生成不了：' + e.message + '<br>' + (line.length > 24 ? line.slice(0, 24) + '…' : line)));
        }
        wrap.append(item);
      });
      out.append(wrap);
      if (lines.length > 40) out.append(note('只画了前 40 行（再多就看不清了），其余内容还在框里。'));
      info.textContent = ok + ' 张二维码，全部本地生成';
    }

    src.ta.addEventListener('input', run);
    [ecc.sel].forEach(s => s.addEventListener('change', run));
    [scaleIn.input, marginIn.input, fgIn.input, bgIn.input].forEach(i => i.addEventListener('input', run));
    root.append(src, row(ecc, scaleIn, marginIn), row(fgIn, bgIn), info, out,
      note('纯前端生成，内容不出这台设备。容错级别越高越「抗脏」，但同样内容会更密；要给码上贴 logo 就用 H。'));
    run();
  }

  /* ---------- 批量出图公用：zip 打包 / canvas 转字节 / 拖拽落区 ---------- */
  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name);
      const data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      const crc = crc32(data);
      const lh = new Uint8Array(30 + name.length);
      const d = new DataView(lh.buffer);
      d.setUint32(0, 0x04034b50, true);
      d.setUint16(4, 20, true);
      d.setUint16(6, 0x0800, true);          /* 文件名按 UTF-8 标记 */
      d.setUint16(8, 0, true);               /* 只存储不压缩，图已经压过了 */
      d.setUint32(14, crc, true);
      d.setUint32(18, data.length, true);
      d.setUint32(22, data.length, true);
      d.setUint16(26, name.length, true);
      lh.set(name, 30);
      parts.push(lh, data);
      const ch = new Uint8Array(46 + name.length);
      const c = new DataView(ch.buffer);
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    const cdSize = central.reduce((a, c) => a + c.length, 0);
    const end = new Uint8Array(22);
    const e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true);
    e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  }

  function blobBytes(cv, mime, q) {
    return new Promise(res => {
      cv.toBlob(b => {
        const fr = new FileReader();
        fr.onload = () => res(new Uint8Array(fr.result));
        fr.readAsArrayBuffer(b);
      }, mime, q);
    });
  }

  /* 落区 + 点选，两个入口都写进同一个 files 数组 */
  function filePick(accept, multiple, label) {
    const pick = el('input');
    pick.type = 'file';
    pick.accept = accept;
    pick.multiple = !!multiple;
    pick.style.display = 'none';
    const files = { list: [] };
    pick.addEventListener('change', () => { files.list = [...pick.files]; if (files.onchange) files.onchange(files.list); });
    const btnPick = btn(label || '选择文件', () => pick.click(), 'primary');
    const dz = el('div', 'drop');
    dz.textContent = '也可以把文件拖到这里（' + (multiple ? '可多选' : '单个') + '）';
    ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('on'); }));
    dz.addEventListener('drop', e => {
      const fs = [...(e.dataTransfer.files || [])];
      if (!fs.length) return;
      files.list = multiple ? fs : fs.slice(0, 1);
      if (files.onchange) files.onchange(files.list);
    });
    const nameOut = el('span', 'note', '还没选文件');
    files.setName = t => { nameOut.textContent = t; };
    return { wrap: row(btnPick, nameOut), dz: dz, pick: pick, files: files, nameOut: nameOut, setName: files.setName };
  }

  /* ---------- 批量加水印 ---------- */
  function watermarkUI(root) {
    const fp = filePick('image/*', true, '选择图片（可多选）');
    const mode = selectField('水印类型', [
      { value: 'text', label: '文字水印' },
      { value: 'logo', label: '图片 / LOGO 水印' }
    ], 'text');
    const text = textField('水印文字', '仅供内部使用', '仅供内部使用');
    const sizeIn = textField('字号（占长边百分比）', '4', '4', 'number');
    const colorIn = textField('文字颜色', '#ffffff', '#ffffff');
    const alphaIn = textField('不透明度（0.05–1）', '0.45', '0.45', 'number');
    const angleIn = textField('旋转角度（度）', '-25', '-25', 'number');
    const posSel = selectField('位置', [
      { value: 'br', label: '右下角' }, { value: 'c', label: '正中间' },
      { value: 'tl', label: '左上角' }, { value: 'bl', label: '左下角' }, { value: 'tr', label: '右上角' }
    ], 'br');
    const tileChk = el('input'); tileChk.type = 'checkbox';
    const outPut = el('div');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.borderRadius = '12px';
    cv.style.display = 'none';
    const info = el('p', 'note');
    let logo = null;

    const posMap = { br: [92, 92], c: [50, 50], tl: [8, 10], bl: [8, 92], tr: [92, 10] };

    async function drawOn(bmp, w, h) {
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bmp, 0, 0, w, h);
      const long = Math.max(w, h);
      const alpha = Math.max(0.02, Math.min(1, parseFloat(alphaIn.input.value) || 0.45));
      const ang = (parseFloat(angleIn.input.value) || 0) * Math.PI / 180;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (mode.sel.value === 'text') {
        const s = Math.max(8, long * (Math.max(0.5, Math.min(30, parseFloat(sizeIn.input.value) || 4)) / 100));
        ctx.font = '600 ' + s + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = colorIn.input.value || '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (tileChk.checked) {
          ctx.translate(w / 2, h / 2);
          ctx.rotate(ang);
          ctx.translate(-w / 2, -h / 2);
          const step = Math.max(s * 4, long / 5);
          for (let y = -h; y < h * 2; y += step) {
            for (let x = -w; x < w * 2; x += step) ctx.fillText(text.input.value || '水印', x, y);
          }
        } else {
          const p = posMap[posSel.sel.value] || posMap.br;
          ctx.translate(w * p[0] / 100, h * p[1] / 100);
          ctx.rotate(ang);
          ctx.fillText(text.input.value || '水印', 0, 0);
        }
      } else if (logo) {
        const lw = w * 0.18, lh = lw * (logo.height / logo.width);
        const p = posMap[posSel.sel.value] || posMap.br;
        const x = w * p[0] / 100 - lw / 2, y = h * p[1] / 100 - lh / 2;
        ctx.translate(w * p[0] / 100, h * p[1] / 100);
        ctx.rotate(ang);
        ctx.drawImage(logo, -lw / 2, -lh / 2, lw, lh);
      }
      ctx.restore();
    }

    async function preview() {
      outPut.textContent = '';
      info.textContent = '';
      const f = fp.files.list[0];
      if (!f) { cv.style.display = 'none'; info.textContent = '选几张图，先在这里预览第一张的效果'; return; }
      let bmp;
      try { bmp = await createImageBitmap(f); } catch (e) { info.textContent = '这张图读不出来：' + e.message; return; }
      const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
      await drawOn(bmp, Math.round(bmp.width * k), Math.round(bmp.height * k));
      cv.style.display = '';
      info.textContent = '预览（' + bmp.width + '×' + bmp.height + '，按比例缩到 ' + cv.width + '×' + cv.height + ' 预览，导出仍是原尺寸）';
    }

    fp.files.onchange = list => {
      fp.setName(list.length ? list.length + ' 张：' + list.map(f => f.name).join('、').slice(0, 60) : '还没选文件');
      preview();
    };
    [mode.sel, posSel.sel].forEach(s => s.addEventListener('change', () => { mode.sel.value === 'logo' ? (logoRow.style.display = '') : (logoRow.style.display = 'none'); preview(); }));
    [text.input, sizeIn.input, colorIn.input, alphaIn.input, angleIn.input].forEach(i => i.addEventListener('input', preview));
    tileChk.addEventListener('change', preview);

    const logoPick = filePick('image/*', false, '选择 LOGO 图片');
    logoPick.files.onchange = async list => {
      logoPick.setName(list.length ? list[0].name : '还没选 LOGO');
      logo = list.length ? await createImageBitmap(list[0]) : null;
      preview();
    };
    const logoRow = row(logoPick.wrap);

    const runBtn = btn('批量加水印并下载 zip', async () => {
      const fs = fp.files.list;
      if (!fs.length) { info.textContent = '先选图片'; return; }
      if (mode.sel.value === 'logo' && !logo) { info.textContent = '先选一张 LOGO 图片'; return; }
      info.textContent = '正在处理 ' + fs.length + ' 张…';
      const out = [];
      const jpeg = /\.(jpe?g)$/i.test(fs[0].name);
      const mime = jpeg ? 'image/jpeg' : 'image/png';
      for (const f of fs) {
        let bmp;
        try { bmp = await createImageBitmap(f); } catch (e) { continue; }
        await drawOn(bmp, bmp.width, bmp.height);
        const bytes = await blobBytes(cv, mime, 0.92);
        out.push({ name: f.name.replace(/\.[^.]+$/, '') + (jpeg ? '_wm.jpg' : '_wm.png'), data: bytes });
      }
      if (!out.length) { info.textContent = '没有处理成功的图片'; return; }
      saveBlob('水印_' + out.length + '张.zip', await zipStore(out).arrayBuffer());
      info.textContent = '已导出 ' + out.length + ' 张到 zip';
    }, 'primary');

    root.append(fp.wrap, fp.dz, fp.pick, el('div', 'sep'),
      row(mode), row(text, sizeIn), row(colorIn, alphaIn), row(angleIn, posSel),
      row((() => { const l = el('label', 'lab'); l.append(tileChk, document.createTextNode(' 平铺满整张（防盗图用这个）')); return l; })()),
      logoRow, btns(runBtn), cv, info,
      note('水印直接在本地 canvas 上画，图片不会上传。文字水印的颜色写 <code>#ffffff</code> 或 <code>rgba(255,255,255,.5)</code> 都行；<br>'
        + '平铺模式按字号自动排间距，适合「仅供内部使用」这类防扩散水印；单点模式按九宫格位置摆，适合放 LOGO。'));
    logoRow.style.display = 'none';
    preview();
  }

  /* ---------- 九宫格 / 多宫格切图 ---------- */
  function gridUI(root) {
    const fp = filePick('image/*', true, '选择图片（可多选）');
    const preset = selectField('切法', [
      { value: '3x3', label: '九宫格 3 × 3' },
      { value: '2x2', label: '四宫格 2 × 2' },
      { value: '3x1', label: '横三格 3 × 1' },
      { value: '1x3', label: '竖三格 1 × 3' },
      { value: '2x3', label: '六宫格 2 × 3' },
      { value: '6x1', label: '长图切 6 段' },
      { value: 'custom', label: '自定义行列' }
    ], '3x3');
    const rIn = textField('行数', '3', '3', 'number');
    const cIn = textField('列数', '3', '3', 'number');
    const padIn = textField('每格留白（像素）', '0', '0', 'number');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.display = 'none';
    const info = el('p', 'note');
    let dims = { w: 0, h: 0 };

    function rc() {
      const p = preset.sel.value;
      if (p === 'custom') return [Math.max(1, Math.min(20, parseInt(rIn.input.value, 10) || 1)), Math.max(1, Math.min(20, parseInt(cIn.input.value, 10) || 1))];
      const m = p.split('x');
      return [parseInt(m[0], 10), parseInt(m[1], 10)];
    }

    async function preview() {
      info.textContent = '';
      const f = fp.files.list[0];
      if (!f) { cv.style.display = 'none'; info.textContent = '选一张图，这里显示切分线'; return; }
      const bmp = await createImageBitmap(f);
      dims = { w: bmp.width, h: bmp.height, bmp: bmp };
      const k = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
      cv.width = Math.round(bmp.width * k);
      cv.height = Math.round(bmp.height * k);
      cv.style.display = '';
      const ctx = cv.getContext('2d');
      ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
      const [r, c] = rc();
      ctx.strokeStyle = 'rgba(208,102,79,.9)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i < r; i++) { const y = cv.height * i / r; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); }
      for (let i = 1; i < c; i++) { const x = cv.width * i / c; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.stroke(); }
      info.textContent = '原图 ' + bmp.width + '×' + bmp.height + '，切成 ' + r + '×' + c + ' = ' + (r * c) + ' 张，每格约 '
        + Math.floor(bmp.width / c) + '×' + Math.floor(bmp.height / r) + ' 像素';
    }

    fp.files.onchange = list => {
      fp.setName(list.length ? list.length + ' 张' : '还没选文件');
      preview();
    };
    [preset.sel, rIn.input, cIn.input].forEach(x => x.addEventListener('change', preview));
    preset.sel.addEventListener('change', () => { const c = preset.sel.value === 'custom'; rIn.style.display = c ? '' : 'none'; cIn.style.display = c ? '' : 'none'; preview(); });

    const goBtn = btn('切图并下载 zip', async () => {
      const fs = fp.files.list;
      if (!fs.length) { info.textContent = '先选图片'; return; }
      const [r, c] = rc();
      const pad = Math.max(0, Math.min(40, parseInt(padIn.input.value, 10) || 0));
      const out = [];
      for (const f of fs) {
        const bmp = await createImageBitmap(f);
        const cw = Math.floor(bmp.width / c), chh = Math.floor(bmp.height / r);
        for (let i = 0; i < r; i++) {
          for (let j = 0; j < c; j++) {
            const t = document.createElement('canvas');
            t.width = cw - pad * 2; t.height = chh - pad * 2;
            const ctx = t.getContext('2d');
            ctx.drawImage(bmp, j * cw + pad, i * chh + pad, t.width, t.height, 0, 0, t.width, t.height);
            const bytes = await blobBytes(t, 'image/png');
            out.push({ name: f.name.replace(/\.[^.]+$/, '') + '_' + (i + 1) + '-' + (j + 1) + '.png', data: bytes });
          }
        }
      }
      saveBlob('切图_' + out.length + '张.zip', await zipStore(out).arrayBuffer());
      info.textContent = '已导出 ' + out.length + ' 张（命名 行-列）到 zip';
    }, 'primary');

    root.append(fp.wrap, fp.dz, fp.pick, row(preset, rIn, cIn), row(padIn), btns(goBtn), cv, info,
      note('不断图、不留缝：直接按宽高均分，余下的几个像素舍去。要发朋友圈九宫格，发的时候按 1-1、1-2… 的顺序贴就是原图。'));
    rIn.style.display = 'none';
    cIn.style.display = 'none';
    preview();
  }

  /* ---------- 证件照：换底 + 规格裁剪 + 相纸拼版 ---------- */
  const ID_SIZE = {
    one: { nm: '一寸 25×35mm', w: 295, h: 413 },
    onemini: { nm: '小一寸 22×32mm', w: 260, h: 378 },
    onebig: { nm: '大一寸 33×48mm', w: 390, h: 567 },
    two: { nm: '二寸 35×49mm', w: 413, h: 579 },
    twomini: { nm: '小二寸 35×45mm', w: 413, h: 531 },
    passport: { nm: '护照 33×48mm', w: 390, h: 567 }
  };

  function idPhotoUI(root) {
    const fp = filePick('image/*', false, '选择照片');
    const specSel = selectField('规格（300 dpi 输出像素）', Object.keys(ID_SIZE).map(k => ({ value: k, label: ID_SIZE[k].nm })), 'one');
    const bgSel = selectField('背景色', [
      { value: '#ffffff', label: '白底' },
      { value: '#438edb', label: '蓝底（标准证件蓝）' },
      { value: '#d9001b', label: '红底' },
      { value: '#c8e1ff', label: '浅蓝' },
      { value: 'keep', label: '保持原背景（只裁尺寸）' }
    ], '#ffffff');
    const tolIn = textField('抠背景容差（0–120，越大去掉越多）', '28', '28', 'number');
    const zoomIn = textField('人像缩放（%）', '100', '100', 'number');
    const oyIn = textField('上下微调（% ，正数往下）', '0', '0', 'number');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.display = 'none';
    const sheetCv = document.createElement('canvas');
    sheetCv.style.maxWidth = '100%';
    sheetCv.style.display = 'none';
    const info = el('p', 'note');
    let srcBmp = null;

    function removeBg(ctx, w, h, tol) {
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      /* 四角取样当背景色，取平均，避免一角有阴影 */
      const pts = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
      let r = 0, g = 0, b = 0;
      pts.forEach(p => { const i = (p[1] * w + p[0]) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; });
      r /= 4; g /= 4; b /= 4;
      for (let i = 0; i < d.length; i += 4) {
        const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b;
        if (Math.sqrt(dr * dr + dg * dg + db * db) < tol) d[i + 3] = 0;
      }
      ctx.putImageData(img, 0, 0);
    }

    async function compose() {
      if (!srcBmp) return null;
      const spec = ID_SIZE[specSel.sel.value];
      const W = spec.w, H = spec.h;
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      const bg = bgSel.sel.value;
      if (bg !== 'keep') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
      const zoom = Math.max(50, Math.min(300, parseFloat(zoomIn.input.value) || 100)) / 100;
      const oy = (parseFloat(oyIn.input.value) || 0) / 100;

      /* 先把原图铺到目标尺寸画布上做抠图，再裁到证件照比例 */
      const tmp = document.createElement('canvas');
      tmp.width = W; tmp.height = H;
      const tctx = tmp.getContext('2d');
      const k = Math.max(W / srcBmp.width, H / srcBmp.height) * zoom;
      const dw = srcBmp.width * k, dh = srcBmp.height * k;
      tctx.drawImage(srcBmp, (W - dw) / 2, (H - dh) / 2 + oy * H, dw, dh);
      if (bg !== 'keep') removeBg(tctx, W, H, Math.max(0, Math.min(120, parseFloat(tolIn.input.value) || 28)));
      ctx.drawImage(tmp, 0, 0);
      return cv;
    }

    async function preview() {
      if (!srcBmp) return;
      await compose();
      cv.style.display = '';
      const spec = ID_SIZE[specSel.sel.value];
      info.textContent = spec.nm + '：' + spec.w + '×' + spec.h + ' 像素 @300dpi';
      buildSheet();
    }

    function buildSheet() {
      /* 6 寸相纸 1200×1800 @300dpi：一寸排 4×2=8 张，二寸排 4 张，按实际尺寸自动算能排几行几列 */
      const SW = 1200, SH = 1800;
      sheetCv.width = SW; sheetCv.height = SH;
      const ctx = sheetCv.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, SW, SH);
      const gap = 10, pad = 20;
      const cols = Math.max(1, Math.floor((SW - pad * 2 + gap) / (cv.width + gap)));
      const rows = Math.max(1, Math.floor((SH - pad * 2 + gap) / (cv.height + gap)));
      let n = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = pad + c * (cv.width + gap), y = pad + r * (cv.height + gap);
          ctx.drawImage(cv, x, y);
          ctx.strokeStyle = 'rgba(0,0,0,.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x - 3.5, y - 3.5, cv.width + 7, cv.height + 7);
          n++;
        }
      }
      sheetCv.style.display = '';
      sheetInfo.textContent = '6 寸相纸（1200×1800，300dpi）能排 ' + n + ' 张，虚线框是裁切线';
    }
    const sheetInfo = el('p', 'note');

    fp.files.onchange = async list => {
      fp.setName(list.length ? list[0].name : '还没选文件');
      srcBmp = list.length ? await createImageBitmap(list[0]) : null;
      await preview();
    };
    [specSel.sel, bgSel.sel].forEach(s => s.addEventListener('change', preview));
    [tolIn.input, zoomIn.input, oyIn.input].forEach(i => i.addEventListener('input', () => { clearTimeout(preview._t); preview._t = setTimeout(preview, 180); }));

    const dlOne = btn('下载证件照 PNG', async () => {
      if (!srcBmp) { info.textContent = '先选一张照片'; return; }
      await compose();
      const bytes = await blobBytes(cv, 'image/png');
      saveBlob('证件照_' + ID_SIZE[specSel.sel.value].w + 'x' + ID_SIZE[specSel.sel.value].h + '.png', pngWithDPI(bytes, 300), 'image/png');
    }, 'primary');

    const dlSheet = btn('下载排版图（相纸）', async () => {
      if (!srcBmp) { info.textContent = '先选一张照片'; return; }
      await compose();
      buildSheet();
      const bytes = await blobBytes(sheetCv, 'image/jpeg', 0.95);
      saveBlob('证件照排版_6寸.jpg', jpegWithDPI(bytes, 300), 'image/jpeg');
    }, 'ghost');

    root.append(fp.wrap, fp.dz, fp.pick, row(specSel, bgSel), row(tolIn, zoomIn, oyIn),
      btns(dlOne, dlSheet), cv, info, el('div', 'sep'), TT.lab('6 寸相纸排版'), sheetCv, sheetInfo,
      note('换底是「按四角取样色做色差抠除」，所以<strong>只适合纯色背景</strong>（照相馆拍的白/蓝底）。生活照那种杂背景会留毛边，别指望它替代 PS 的 AI 抠图。<br>'
        + '去掉背景后先铺目标底色再叠人像，所以头发边缘的过渡色会有一点残留——把容差调小一点会更自然。<br>'
        + '导出会真的写 300dpi（PNG 插 pHYs、JPEG 改 JFIF 密度），拿去打印店不会缩成 72dpi。'));
  }

  /* ---------- 手写签名（透明底 PNG） ---------- */
  function signatureUI(root) {
    const thick = textField('笔粗（像素）', '4', '4', 'number');
    const color = textField('墨色', '#111111', '#111111');
    const cv = document.createElement('canvas');
    cv.width = 900; cv.height = 360;
    cv.style.width = '100%';
    cv.style.maxWidth = '900px';
    cv.style.borderRadius = '14px';
    cv.style.border = '1.5px dashed var(--line)';
    cv.style.background = 'repeating-conic-gradient(#f4f1ec 0 25%, #fbf8f3 0 50%) 0 0/18px 18px';
    cv.style.touchAction = 'none';
    const info = el('p', 'note', '用鼠标或手指在框里签，笔画会按你写的实时显示；导出是透明底 PNG，可直接盖到合同上。');
    const ctx = cv.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let drawing = false, last = null;
    const stack = [];

    function pushUndo() {
      stack.push(cv.toDataURL('image/png'));
      if (stack.length > 20) stack.shift();
    }
    function pt(e) {
      const r = cv.getBoundingClientRect();
      const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      const y = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      return { x: x * (cv.width / r.width), y: y * (cv.height / r.height) };
    }
    function down(e) {
      e.preventDefault();
      pushUndo();
      drawing = true;
      last = pt(e);
    }
    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = pt(e);
      ctx.strokeStyle = color.input.value || '#111';
      ctx.lineWidth = Math.max(1, Math.min(40, parseFloat(thick.input.value) || 4));
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    }
    function up() { drawing = false; last = null; }
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    cv.addEventListener('touchstart', down, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    cv.addEventListener('touchend', up);

    const undoBtn = btn('撤销一笔', () => {
      const d = stack.pop();
      if (!d) { TT.flash(info, '没有可撤销的了'); return; }
      const im = new Image();
      im.onload = () => { ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(im, 0, 0); };
      im.src = d;
    }, 'ghost');

    const clearBtn = btn('清空', () => {
      pushUndo();
      ctx.clearRect(0, 0, cv.width, cv.height);
    }, 'ghost');

    const dlBtn = btn('下载透明 PNG', async () => {
      /* 裁到墨迹包围盒 + 留 12px 边，避免签名贴边 */
      const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          if (img[(y * cv.width + x) * 4 + 3] > 8) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0) { TT.flash(info, '还是空的，先签个名'); return; }
      const m = 12;
      x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
      x1 = Math.min(cv.width - 1, x1 + m); y1 = Math.min(cv.height - 1, y1 + m);
      const out = document.createElement('canvas');
      out.width = x1 - x0 + 1;
      out.height = y1 - y0 + 1;
      out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      const bytes = await blobBytes(out, 'image/png');
      saveBlob('签名_' + out.width + 'x' + out.height + '.png', bytes, 'image/png');
      info.textContent = '已导出 ' + out.width + '×' + out.height + ' 透明底 PNG（已按墨迹裁边）';
    }, 'primary');

    root.append(row(thick, color), cv, btns(undoBtn, clearBtn, dlBtn), info,
      note('透明底 PNG 的好处：盖到 PDF / Word / 图片上不会有白框，也不嫌纸张底色。<br>'
        + '写小一点、写慢一点笔画更稳；如果签歪了直接「撤销一笔」重来，最多能撤 20 步。'));
  }


  /* ---------- 条形码（Code 128 / EAN-13 / Code 39） ---------- */
  const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 '
    + '112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 '
    + '321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 '
    + '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 '
    + '311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 '
    + '141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 '
    + '121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 '
    + '114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');

  const C39 = {
    '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000', '4': '000110001',
    '5': '100110000', '6': '001110000', '7': '000100101', '8': '100100100', '9': '001100100',
    'A': '100001001', 'B': '001001001', 'C': '101001000', 'D': '000011001', 'E': '100011000',
    'F': '001011000', 'G': '000001101', 'H': '100001100', 'I': '001001100', 'J': '000011100',
    'K': '100000011', 'L': '001000011', 'M': '101000010', 'N': '000010011', 'O': '100010010',
    'P': '001010010', 'Q': '000000111', 'R': '100000110', 'S': '001000110', 'T': '000010110',
    'U': '110000001', 'V': '011000001', 'W': '111000000', 'X': '010010001', 'Y': '110010000',
    'Z': '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', '$': '010101000',
    '/': '010100010', '+': '010001010', '%': '000101010', '*': '010010100'
  };

  const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  const EAN_P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  function c128Bits(s) {
    const useC = /^\d+$/.test(s) && s.length >= 4 && s.length % 2 === 0;
    const codes = [useC ? 105 : 104];
    if (useC) {
      for (let i = 0; i < s.length; i += 2) codes.push(parseInt(s.substr(i, 2), 10));
    } else {
      for (const ch of s) {
        const v = ch.charCodeAt(0);
        if (v < 32 || v > 126) throw new Error('Code 128B 只支持可见 ASCII 字符，遇到「' + ch + '」不行——中文请换二维码');
        codes.push(v - 32);
      }
    }
    let sum = codes[0];
    for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
    const chk = sum % 103;
    codes.push(chk, 106);
    let bits = '';
    codes.forEach(c => {
      const pat = C128[c];
      for (let i = 0; i < pat.length; i++) bits += (i % 2 === 0 ? '1' : '0').repeat(+pat[i]);
    });
    return { bits: bits, chk: chk, charset: useC ? 'Code 128C（纯数字压缩）' : 'Code 128B' };
  }

  function ean13Bits(raw) {
    let s = String(raw).replace(/\D/g, '');
    if (s.length === 12) {
      let sum = 0;
      for (let i = 0; i < 12; i++) sum += (+s[i]) * (i % 2 ? 3 : 1);
      s += String((10 - sum % 10) % 10);
    }
    if (s.length !== 13) throw new Error('EAN-13 需要 12 位数字（自动补校验位）或完整 13 位，现在是 ' + s.length + ' 位');
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += (+s[i]) * (i % 2 ? 3 : 1);
    const chk = (10 - sum % 10) % 10;
    if (chk !== +s[12]) throw new Error('第 13 位校验位应是 ' + chk + '，你填的是 ' + s[12]);
    const par = EAN_P[+s[0]];
    let bits = '101';
    for (let i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? EAN_L : EAN_G)[+s[i]];
    bits += '01010';
    for (let i = 7; i <= 12; i++) bits += EAN_R[+s[i]];
    bits += '101';
    return { bits: bits, code: s, chk: chk, charset: 'EAN-13' };
  }

  function c39Bits(raw) {
    const s = String(raw).toUpperCase();
    if (!/^[0-9A-Z\-. $/+%]+$/.test(s)) throw new Error('Code 39 只认大写字母、数字和 - . 空格 $ / + %');
    const seq = '*' + s + '*';
    let bits = '';
    for (let i = 0; i < seq.length; i++) {
      const p = C39[seq[i]];
      for (let j = 0; j < 9; j++) bits += (j % 2 === 0 ? '1' : '0').repeat(p[j] === '1' ? 3 : 1);
      if (i < seq.length - 1) bits += '0';
    }
    return { bits: bits, charset: 'Code 39' };
  }

  function barcodeUI(root) {
    const kind = selectField('码制', [
      { value: 'code128', label: 'Code 128（通用，字母数字符号都行）' },
      { value: 'ean13', label: 'EAN-13（商品条码，12 或 13 位数字）' },
      { value: 'code39', label: 'Code 39（资产标签、工业）' }
    ], 'code128');
    const val = textField('内容', 'ABC-1234', 'ABC-1234');
    const wIn = textField('条宽（每模块像素）', '2', '2', 'number');
    const hIn = textField('条高（像素）', '90', '90', 'number');
    const quietIn = textField('左右静区（模块数）', '10', '10', 'number');
    const txtChk = el('input');
    txtChk.type = 'checkbox';
    txtChk.checked = true;
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.background = '#fff';
    cv.style.borderRadius = '10px';
    const info = el('p', 'note');

    function build() {
      const s = val.input.value;
      if (!s) return null;
      return kind.sel.value === 'ean13' ? ean13Bits(s) : kind.sel.value === 'code39' ? c39Bits(s) : c128Bits(s);
    }

    function render() {
      try {
        const r = build();
        if (!r) { info.textContent = '输入内容后自动生成'; return; }
        const m = Math.max(1, Math.min(8, parseFloat(wIn.input.value) || 2));
        const h = Math.max(30, Math.min(240, parseFloat(hIn.input.value) || 90));
        const q = Math.max(2, Math.min(30, parseFloat(quietIn.input.value) || 10));
        const showTxt = txtChk.checked;
        const label = r.code || val.input.value;
        const W = Math.ceil((r.bits.length + q * 2) * m);
        const H = Math.ceil(h + (showTxt ? 26 : 6));
        cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#000';
        for (let i = 0; i < r.bits.length; i++) {
          if (r.bits[i] === '1') ctx.fillRect((q + i) * m, 0, m, h);
        }
        if (showTxt) {
          ctx.font = '500 ' + Math.min(18, Math.max(11, m * 7)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, W / 2, h + 18);
        }
        cv.style.width = Math.min(W, 900) + 'px';
        info.textContent = r.charset + '　总宽 ' + W + '×' + H + ' px'
          + (r.code ? '　码值 ' + r.code : '') + (r.chk == null ? '　（Code 39 无校验位）' : '　校验位 ' + r.chk);
        cv.dataset.name = (label || 'barcode').replace(/[^\w.-]+/g, '_');
      } catch (e) {
        info.textContent = '⚠ ' + e.message;
        cv.width = 1; cv.height = 1;
      }
    }

    [val.input, wIn.input, hIn.input, quietIn.input].forEach(i => i.addEventListener('input', render));
    txtChk.addEventListener('change', render);
    kind.sel.addEventListener('change', render);

    const dl = btn('下载 PNG', async () => {
      if (!cv.width) { info.textContent = '先生成出来'; return; }
      const bytes = await blobBytes(cv, 'image/png');
      saveBlob('条码_' + (cv.dataset.name || 'barcode') + '.png', pngWithDPI(bytes, 300), 'image/png');
    }, 'primary');

    root.append(row(kind), row(val, wIn, hIn), row(quietIn,
      (() => { const l = el('label', 'lab'); l.append(txtChk, document.createTextNode(' 条下方显示内容')); return l; })()),
      btns(dl), cv, info,
      note('Code 128 是最通用的：字母、数字、<code>-</code> <code>_</code> <code>/</code> 都能放，纯数字且偶数位时会自动切到压缩模式让条码更短。<br>'
        + 'EAN-13 是超市商品条码，填 12 位自动补第 13 位校验位，填 13 位会先校验对不对。<br>'
        + '导出 PNG 按 300dpi 写头，条宽 2 px 时约 0.17 mm 窄条，普通激光打印机够用；上印刷机建议条宽调到 3–4。'));
    render();
  }

  /* ---------- PDF 工具箱（合并 / 拆页 / 图片转 PDF / 文字水印） ---------- */
  /* pdf-lib 513KB，已拆成 lib-pdf.js 按需加载：第一次进 PDF 工具就开始下，
     等用户选好文件点按钮时基本已经到齐；断了网这里会抛错，页面照常能用别的工具 */
  async function pdfBits() {
    await TT.lib('pdf');
    const P = window.PDFLib;
    if (!P) throw new Error('PDF 引擎没加载上，检查网络后刷新一下页面');
    return P;
  }
  function readBytes(f) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(new Uint8Array(fr.result));
      fr.onerror = () => rej(fr.error);
      fr.readAsArrayBuffer(f);
    });
  }
  function pdfSave(pdf, fname) {
    return pdf.save().then(u8 => { saveBlob(fname, u8, 'application/pdf'); return u8.length; });
  }
  /* 页范围 "1-3,5,7-9" → [0,1,2,4,6,7,8] */
  function parsePages(txt, total) {
    const out = [];
    String(txt).split(/[，,\s]+/).filter(Boolean).forEach(seg => {
      const m = seg.match(/^(\d+)\s*[-~－]\s*(\d+)$/);
      if (m) {
        let a = +m[1], b = +m[2];
        if (a > b) { const t = a; a = b; b = t; }
        for (let i = a; i <= b; i++) if (i >= 1 && i <= total) out.push(i - 1);
      } else if (/^\d+$/.test(seg)) {
        const i = +seg;
        if (i >= 1 && i <= total) out.push(i - 1);
      }
    });
    return [...new Set(out)].sort((a, b) => a - b);
  }

  function pdfToolUI(root) {
    TT.lib('pdf').catch(() => {});    /* 1224c：pdf-lib 513KB 按需加载，进工具就开始下 */
    /* --- 0 预览 ---
       两条渲染路：
       A 浏览器自带阅读器（iframe + blob URL）：零下载、桌面体验最好，但手机 Chrome 根本不内嵌 PDF，iOS 只画第一页。
       B pdf.js：能画任意浏览器，代价是要下 ~1.6MB（按需、只下一次）。
       策略：桌面默认走 A；手机（或 A 明显不行的环境）先弹窗问一句要不要加载 B；用户选过「加载」就记在 localStorage，
       以后直接走 B 不再问。也可随时点「改用 pdf.js 渲染」手动切。 */
    const PDFJS_VER = '4.10.38';   /* 5.x 在 Chrome 128 一类稍旧的浏览器上会报 toHex，4.10 兼容面更宽 */
    const PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VER + '/';
    const PREF_KEY = 'tools.pdfjs.pref';

    const vPick = filePick('application/pdf,.pdf', false, '选择一个 PDF 预览');
    const vInfo = el('p', 'note', '选一个 PDF 就能在这里翻看，文件不上传。');
    const vFrame = el('iframe', 'pdfview');
    vFrame.setAttribute('title', 'PDF 预览');
    vFrame.hidden = true;
    const vBox = el('div', 'pdfbox');
    vBox.hidden = true;
    const vCanvas = el('canvas', 'pdfcanvas');
    /* pdf.js 模式的粘性导航条：页码 + 翻页 + 缩放 + 全屏，读长页时贴住容器顶部（1222n） */
    const vBar = el('div', 'pdfbar');
    const vBarPrev = btn('‹', () => vShow(vCur - 1), 'ghost');
    const vBarNext = btn('›', () => vShow(vCur + 1), 'ghost');
    const vBarPg = document.createElement('input');
    vBarPg.type = 'text';
    vBarPg.className = 'pdfpg';
    vBarPg.value = '1';
    vBarPg.setAttribute('aria-label', '跳到第几页');
    const vBarTot = el('span', 'pg', '/ 1');
    const vBarZ = el('span', 'pg', '100%');
    vBar.append(
      vBarPrev, vBarPg, vBarTot, vBarNext,
      btn('－', () => vZoom(vz / 1.25), 'ghost'), vBarZ, btn('＋', () => vZoom(vz * 1.25), 'ghost'),
      btn('适应宽度', () => vZoom(1), 'ghost'),
      btn('整页', () => vFitPage(), 'ghost'),
      btn('全屏', () => {
        if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
        const r = vBox.requestFullscreen ? vBox.requestFullscreen() : null;
        if (r && r.catch) r.catch(() => vBox.classList.add('fsfake'));
      }, 'ghost')
    );
    vBar.hidden = true;
    vBox.append(vBar, vCanvas);
    const vHint = el('p', 'note', '这片区域空白或黑屏？点上面「新窗口打开」交给系统阅读器，或者用 pdf.js 渲染。');
    const vPageIn = textField('跳到第几页', '1', '1');
    let vUrl = '', vPages = 0, vCur = 1, vName = '', vExtra = '', vDoc = null;
    let vMode = '', vBytes = null, vPdf = null, vBusy = false, vz = 1, vErr = null;

    /* 偏好三态：'1' 走 pdf.js，'0' 明确要原生（手机也别再问），没值就按设备默认 */
    function lsPref() {
      try { const v = localStorage.getItem(PREF_KEY); return v === '1' ? 1 : v === '0' ? 0 : null; }
      catch (e) { return null; }
    }
    function lsSetPref(on) { try { localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch (e) {} }

    /* 手机浏览器基本都不内嵌 PDF：安卓 Chrome 只给下载 / 空白，iOS 只画第一页 */
    function readerLikelyBroken() {
      const ua = navigator.userAgent || '';
      return /Android|iPhone|iPad|iPod/i.test(ua);
    }

    /* 当前页的纸张大小，翻页后跟着变（读不出就当没说） */
    function vPaper() {
      try {
        const s = vDoc.getPage(vCur - 1).getSize();
        const mm = v => Math.round(v * 25.4 / 72);
        let p = '';
        if (Math.abs(s.width - 595.28) < 6 && Math.abs(s.height - 841.89) < 6) p = '（A4）';
        else if (Math.abs(s.width - 841.89) < 6 && Math.abs(s.height - 595.28) < 6) p = '（A4 横）';
        else if (Math.abs(s.width - 419.53) < 6 && Math.abs(s.height - 595.28) < 6) p = '（A5）';
        return mm(s.width) + '×' + mm(s.height) + ' mm' + p;
      } catch (e) { return ''; }
    }

    function vInfoText(extra) {
      const paper = vDoc ? vPaper() : '';
      return vName + '　共 ' + vPages + ' 页，正在看第 ' + vCur + ' 页'
        + (paper ? '　· 本页 ' + paper : '') + (vExtra ? '　· ' + vExtra : '') + (extra ? '　· ' + extra : '');
    }

    /* ---- pdf.js：库和 worker 都先抓成 blob 再加载 ----
       跨域的 script 标签、跨域 Worker 都会被浏览器挡；jsdelivr 带 CORS，fetch 成 text 再造同源 blob 最稳。 */
    let pdfjsP = null;
    function loadPdfjs() {
      if (window.__ttPdfjs) return Promise.resolve(window.__ttPdfjs);
      if (pdfjsP) return pdfjsP;
      const grab = async p => {
        const r = await fetch(PDFJS_BASE + p);
        if (!r.ok) throw new Error('pdf.js 下载失败 HTTP ' + r.status);
        return r;
      };
      pdfjsP = (async () => {
        const libTxt = await (await grab('build/pdf.min.mjs')).text();
        const libUrl = URL.createObjectURL(new Blob([libTxt], { type: 'text/javascript' }));
        const lib = await import(libUrl);
        const wTxt = await (await grab('build/pdf.worker.min.mjs')).text();
        lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([wTxt], { type: 'text/javascript' }));
        window.__ttPdfjs = lib;
        return lib;
      })().catch(e => { pdfjsP = null; throw e; });
      return pdfjsP;
    }

    async function paintCanvas(cv, page, hostW, cssW) {
      const vp1 = page.getViewport({ scale: 1 });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const scale = Math.max(0.15, (hostW - 2) / vp1.width) * dpr;
      const vp = page.getViewport({ scale });
      cv.width = Math.round(vp.width);
      cv.height = Math.round(vp.height);
      cv.style.width = cssW ? cssW + 'px' : '100%';
      cv.style.height = 'auto';
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, canvas: cv, viewport: vp }).promise;
    }

    async function renderPage() {
      if (vMode !== 'pdfjs' || !vPdf) return;
      vBarPg.value = String(vCur);
      vBarTot.textContent = '/ ' + (vPages || vPdf.numPages || 1);
      vBarZ.textContent = Math.round(vz * 100) + '%';
      try {
        const page = await vPdf.getPage(vCur);
        const hostW = Math.max(120, (vBox.clientWidth || 600) * vz);
        await paintCanvas(vCanvas, page, hostW, vz !== 1 ? Math.round(hostW) : 0);
        if (vErr) { vErr.remove(); vErr = null; }
      } catch (e) {
        /* 只往 box 里加一条错误，别把导航条一起清掉 */
        if (!vErr) { vErr = el('p', 'note'); vBox.append(vErr); }
        vErr.textContent = '这一页渲染失败：' + e.message;
      }
    }
    function vZoom(v) { vz = Math.max(0.2, Math.min(4, v)); renderPage(); }
    /* 整页：把一整页缩放到容器（去掉导航条）里全部可见，2026-12-22 用户要的「放大到整个页面」 */
    async function vFitPage() {
      if (vMode !== 'pdfjs' || !vPdf) return;
      try {
        const page = await vPdf.getPage(vCur);
        const vp1 = page.getViewport({ scale: 1 });
        const availW = Math.max(120, (vBox.clientWidth || 600) - 4);
        const availH = Math.max(120, (vBox.clientHeight || 600) - (vBar.offsetHeight || 0) - 6);
        /* vz 是相对「按宽铺满」的倍数，所以拿高度比除以宽度比就是整页系数 */
        const byW = availW / vp1.width;
        const byH = availH / vp1.height;
        vZoom(Math.min(1, byH / byW));
      } catch (e) {
        if (!vErr) { vErr = el('p', 'note'); vBox.append(vErr); }
        vErr.textContent = '算整页尺寸失败：' + e.message;
      }
    }
    window.addEventListener('resize', () => { if (vMode === 'pdfjs') renderPage(); });
    document.addEventListener('fullscreenchange', () => { if (vMode === 'pdfjs') renderPage(); });
    document.addEventListener('webkitfullscreenchange', () => { if (vMode === 'pdfjs') renderPage(); });

    function showMode(mode) {
      vMode = mode;
      vFrame.hidden = mode !== 'iframe';
      vBox.hidden = mode !== 'pdfjs';
      vHint.hidden = mode === 'pdfjs';
      /* pdf.js 自带 canvas 没有工具条，翻页/缩放走 box 顶部的粘性导航条；
         iframe 模式是浏览器自带阅读器，那块导航条不需要，仍用页面上的翻页行 */
      vBar.hidden = mode !== 'pdfjs';
      vNavRow.style.display = mode === 'pdfjs' ? 'none' : '';
      /* 切换按钮一次只露一个：在原生里给「改用 pdf.js 渲染」，在 pdf.js 里给「改用原生渲染」 */
      vJsb.hidden = mode === 'pdfjs';
      vNative.hidden = mode !== 'pdfjs';
    }

    /* 切到 pdf.js：下库 → 解析 → 画当前页 */
    async function usePdfjs() {
      if (vBusy) return;
      vBusy = true;
      vInfo.textContent = '正在加载 pdf.js（首次约 1.6MB，之后走缓存）…';
      try {
        const lib = await loadPdfjs();
        if (!vPdf) {
          vPdf = await lib.getDocument({
            data: vBytes.slice(0),
            cMapUrl: PDFJS_BASE + 'cmaps/',
            cMapPacked: true,
            standardFontDataUrl: PDFJS_BASE + 'standard_fonts/'
          }).promise;
          if (!vPages) { vPages = vPdf.numPages; }
        }
        showMode('pdfjs');
        await renderPage();
        lsSetPref(true);
        vInfo.textContent = vInfoText('pdf.js 渲染');
      } catch (e) {
        showMode('iframe');
        vInfo.textContent = vInfoText('pdf.js 没加载成（' + e.message + '），先用浏览器阅读器');
      } finally { vBusy = false; }
    }

    /* 问一句要不要下 pdf.js：只在「自带阅读器大概率不行」时弹 */
    function askPdfjs() {
      const mask = el('div', 'mask');
      const sheet = el('div', 'sheet');
      const head = el('div', 'sheet-head');
      head.append(el('b', '', '这个浏览器不能内嵌 PDF'));
      const x = el('button', 'sheet-x', '×');
      head.append(x);
      const body = el('div', 'sheet-sub',
        '手机浏览器（安卓 Chrome、iOS Safari）基本都不在页面里显示 PDF：安卓 Chrome 出来一片空白，iOS 只画第一页。'
        + '要我在页面里用 pdf.js 渲染吗？需要下载约 1.6MB，只下一次，之后记住不再问；'
        + '不想下就点「新窗口打开」，交给系统阅读器。');
      const foot = el('div', 'sheet-foot');
      function kill() { mask.remove(); document.removeEventListener('keydown', onEsc); }
      function onEsc(e) { if (e.key === 'Escape') kill(); }
      x.addEventListener('click', () => { kill(); keepReader(); });
      document.addEventListener('keydown', onEsc);
      foot.append(
        btn('加载 pdf.js', () => { kill(); usePdfjs(); }, 'primary'),
        btn('先不加载', () => { kill(); keepReader(); }, 'ghost')
      );
      sheet.append(head, body, foot);
      mask.append(sheet);
      document.body.append(mask);
    }
    function keepReader() {
      showMode('iframe');
      vPaint();
      vInfo.textContent = vInfoText('浏览器阅读器；空白就点「新窗口打开」或「改用 pdf.js 渲染」');
    }

    function vPaint() {
      if (vMode === 'pdfjs') { renderPage(); }
      else if (vUrl) {
        /* 页码靠 URL 片段 #page=N 交给阅读器自己跳，改 src 即生效 */
        vFrame.src = vUrl + '#page=' + vCur + '&view=FitH&navpanes=0';
      }
      vPageIn.input.value = String(vCur);
      if (vUrl) vInfo.textContent = vInfoText('');
    }
    function vShow(n) {
      if (!vUrl || !vPages) return;
      vCur = Math.max(1, Math.min(vPages, parseInt(n, 10) || 1));
      vPaint();
    }
    const vPrev = btn('‹ 上一页', () => vShow(vCur - 1), 'ghost');
    const vNext = btn('下一页 ›', () => vShow(vCur + 1), 'ghost');
    const vGo = btn('跳过去', () => vShow(vPageIn.input.value), 'ghost');
    vPageIn.input.addEventListener('keydown', e => { if (e.key === 'Enter') vShow(vPageIn.input.value); });
    const vNavRow = row(vPageIn, vPrev, vNext, vGo);
    vBarPg.addEventListener('keydown', e => { if (e.key === 'Enter') vShow(vBarPg.value); });
    vBarPg.addEventListener('change', () => vShow(vBarPg.value));
    const vOpen = btn('新窗口打开', () => { if (vUrl) window.open(vUrl, '_blank'); }, 'ghost');
    const vJsb = btn('改用 pdf.js 渲染', () => usePdfjs(), 'ghost');
    /* 反过来切回浏览器自带阅读器：清掉偏好，之后选文件不再自动走 pdf.js（1222o） */
    const vNative = btn('改用原生渲染', () => {
      if (!vUrl) return;
      lsSetPref(false);
      showMode('iframe');
      vPaint();
      vInfo.textContent = vInfoText('浏览器自带阅读器');
    }, 'ghost');
    vNative.hidden = true;
    /* 放大看：铺满屏幕 + 可切真全屏 + pdf.js 模式下可缩放（1222m）
       旧版借的是通用 .sheet（上限 720px），大屏上也就 720 宽，「放大」等于没放。 */
    const vBig = btn('放大看', () => {
      if (!vUrl) return;
      const mask = el('div', 'mask mask-pdf');
      const sheet = el('div', 'sheet sheet-pdfbig');
      const head = el('div', 'sheet-head');
      head.append(el('b', '', '预览 · ' + (vName || 'PDF')));
      const x = el('button', 'sheet-x', '×');
      head.append(x);
      const sub = el('div', 'sheet-sub');
      const stage = el('div', 'pdfstage');
      const tools = el('div', 'pdftools');
      const foot = el('div', 'sheet-foot');
      const isJs = !!(vMode === 'pdfjs' && vPdf);
      const zLbl = el('span', 'znum', '100%');
      let zf = 1, cv = null, fr = null, dead = false, errEl = null, pending = 0;

      function subTxt() {
        if (!vPages) { sub.textContent = ''; return; }
        sub.textContent = '共 ' + vPages + ' 页 · 第 ' + vCur + ' 页'
          + (isJs ? '' : '　·　这层是浏览器自带阅读器，缩放用它自己的工具条或 Ctrl+滚轮');
      }
      function bPaint() {
        if (dead) return;
        subTxt();
        vPageIn.input.value = String(vCur);
        zLbl.textContent = Math.round(zf * 100) + '%';
        if (!isJs) {
          if (fr) fr.src = vUrl + '#page=' + vCur + '&view=FitH&navpanes=0';
          return;
        }
        const me = ++pending;
        vPdf.getPage(vCur).then(page => {
          if (dead || me !== pending) return;
          const vp1 = page.getViewport({ scale: 1 });
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const hostW = Math.max(160, (stage.clientWidth || 800) - 4);
          const cssW = Math.max(120, hostW * zf);
          /* 画布像素按 CSS 宽度 × dpr 走，超出容器就让 .pdfstage 横向滚动 */
          const vp = page.getViewport({ scale: (cssW / vp1.width) * dpr });
          cv.width = Math.round(vp.width);
          cv.height = Math.round(vp.height);
          cv.style.width = Math.round(vp.width / dpr) + 'px';
          cv.style.height = 'auto';
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, cv.width, cv.height);
          if (errEl) { errEl.remove(); errEl = null; }
          return page.render({ canvasContext: ctx, canvas: cv, viewport: vp }).promise;
        }).catch(e => {
          if (dead) return;
          if (!errEl) { errEl = el('p', 'note'); stage.append(errEl); }
          errEl.textContent = '这一页渲染失败：' + e.message;
        });
      }
      function zSet(v) { zf = Math.max(0.2, Math.min(6, v)); bPaint(); }
      /* 整页：一层里也能一次看完整张纸（相对「按宽铺满」的倍数） */
      function zFitPage() {
        if (!isJs) return;
        vPdf.getPage(vCur).then(page => {
          if (dead) return;
          const vp1 = page.getViewport({ scale: 1 });
          const availW = Math.max(120, (stage.clientWidth || 800) - 4);
          const availH = Math.max(120, stage.clientHeight || 600);
          zSet(Math.min(1, (availH / vp1.height) / (availW / vp1.width)));
        }).catch(() => {});
      }
      function go(n) {
        if (!vPages) return;
        vCur = Math.max(1, Math.min(vPages, parseInt(n, 10) || 1));
        bPaint();
      }
      function reflow() { if (!dead) bPaint(); }
      function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
      function toggleFs() {
        if (isFs()) {
          const out = document.exitFullscreen || document.webkitExitFullscreen;
          if (out) try { out.call(document); } catch (e) {}
          return;
        }
        const req = sheet.requestFullscreen || sheet.webkitRequestFullscreen;
        if (req) { try { const r = req.call(sheet); if (r && r.catch) r.catch(() => sheet.classList.add('fsfake')); } catch (e) { sheet.classList.add('fsfake'); } }
        else sheet.classList.add('fsfake');   /* iOS Safari 不给元素全屏，退化成铺满视口的假全屏 */
      }
      function kill() {
        dead = true;
        mask.remove();
        document.removeEventListener('keydown', onEsc);
        window.removeEventListener('resize', reflow);
        document.removeEventListener('fullscreenchange', reflow);
        document.removeEventListener('webkitfullscreenchange', reflow);
        if (isFs()) {
          const out = document.exitFullscreen || document.webkitExitFullscreen;
          if (out) try { out.call(document); } catch (e) {}
        }
        if (vUrl) vPaint();   /* 把主视图同步到放大层里翻到的那一页 */
      }
      function onEsc(e) { if (e.key === 'Escape' && !isFs()) kill(); }
      x.addEventListener('click', kill);
      document.addEventListener('keydown', onEsc);
      window.addEventListener('resize', reflow);
      document.addEventListener('fullscreenchange', reflow);
      document.addEventListener('webkitfullscreenchange', reflow);

      if (isJs) {
        cv = el('canvas', 'pdfcanvas');
        stage.append(cv);
      } else {
        fr = el('iframe', 'pdfview');
        fr.setAttribute('title', 'PDF 预览（放大）');
        fr.style.cssText = 'width:100%;height:100%;border:0;border-radius:10px;background:#f4f2ee;display:block';
        stage.append(fr);
      }

      tools.append(btn('上一页', () => go(vCur - 1), 'ghost'), btn('下一页', () => go(vCur + 1), 'ghost'));
      if (isJs) {
        tools.append(
          btn('－', () => zSet(zf / 1.25), 'ghost'), zLbl, btn('＋', () => zSet(zf * 1.25), 'ghost'),
          btn('适应宽度', () => zSet(1), 'ghost'), btn('整页', zFitPage, 'ghost')
        );
      } else {
        tools.append(btn('用 pdf.js 放大（可缩放）', () => { kill(); usePdfjs(); }, 'ghost'));
      }
      tools.append(btn('全屏', toggleFs, 'ghost'));

      foot.append(btn('关闭', kill, 'ghost'));
      sheet.append(head, sub, tools, stage, foot);
      mask.append(sheet);
      document.body.append(mask);
      bPaint();
    }, 'ghost');

    vPick.files.onchange = async list => {
      const f = list[0];
      vPick.setName(f ? f.name : '还没选文件');
      if (vUrl) { URL.revokeObjectURL(vUrl); vUrl = ''; }
      vPages = 0; vCur = 1; vName = ''; vExtra = ''; vPdf = null; vBytes = null; vz = 1;
      if (vErr) { vErr.remove(); vErr = null; }
      if (vPdf && vPdf.destroy) { try { vPdf.destroy(); } catch (e) {} vPdf = null; }
      if (!f) {
        vFrame.hidden = true;
        vFrame.removeAttribute('src');
        vBox.hidden = true;
        vMode = '';
        vInfo.textContent = '还没选文件';
        return;
      }
      vUrl = URL.createObjectURL(f);
      vName = f.name;
      vInfo.textContent = '正在读…';
      const pref0 = lsPref();
      const wantPdfjs = pref0 === 1 || (pref0 === null && readerLikelyBroken());
      if (wantPdfjs) vInfo.textContent = '正在准备 pdf.js…';
      try {
        const bytes = await readBytes(f);
        vBytes = bytes;
        const P = await pdfBits();
        let d = null, locked = false;
        try { d = await P.PDFDocument.load(bytes); }
        catch (e1) { locked = true; d = await P.PDFDocument.load(bytes, { ignoreEncryption: true }); }
        vDoc = d;
        vPages = d.getPageCount();
        vExtra = '文件 ' + (f.size / 1024 < 1024 ? Math.round(f.size / 1024) + ' KB' : (f.size / 1048576).toFixed(1) + ' MB')
          + (locked ? '　⚠ 这份 PDF 加密了，渲染可能要密码' : '');
      } catch (e) {
        vDoc = null; vPages = 0;
        vExtra = '（页数读不出：' + e.message + '，跳页按钮不生效）';
      }
      if (pref0 === 1) { usePdfjs(); return; }           /* 之前选过 pdf.js，直接走 */
      if (pref0 === 0) {                                 /* 明确选过原生渲染：不再问 */
        showMode('iframe');
        vPaint();
        return;
      }
      if (readerLikelyBroken()) {                        /* 手机：先问一句 */
        showMode('iframe');
        vInfo.textContent = vInfoText('等你决定用哪种方式看');
        askPdfjs();
        return;
      }
      showMode('iframe');
      vPaint();
    };

    /* --- 1 合并 --- */
    const mPick = filePick('application/pdf,.pdf', true, '选择 PDF（可多选）');
    const mInfo = el('p', 'note');
    mPick.files.onchange = list => mPick.setName(list.length ? '按这个顺序合并：' + list.map(f => f.name).join(' → ') : '还没选文件');
    const mBtn = btn('合并并下载', async () => {
      const fs = mPick.files.list;
      if (fs.length < 2) { mInfo.textContent = '至少选 2 个 PDF'; return; }
      mInfo.textContent = '正在合并 ' + fs.length + ' 个文件…';
      try {
        const P = await pdfBits();
        const out = await P.PDFDocument.create();
        for (const f of fs) {
          const src = await P.PDFDocument.load(await readBytes(f), { ignoreEncryption: true });
          const pages = await out.copyPages(src, src.getPageIndices());
          pages.forEach(p => out.addPage(p));
        }
        const n = out.getPageCount();
        await pdfSave(out, '合并_' + fs.length + '个文件_' + n + '页.pdf');
        mInfo.textContent = '合并好了：' + n + ' 页';
      } catch (e) { mInfo.textContent = '⚠ ' + e.message; }
    }, 'primary');

    /* --- 2 拆页 / 提取 --- */
    const sPick = filePick('application/pdf,.pdf', false, '选择一个 PDF');
    const rangeIn = textField('要的页（如 1-3,5,7-9，留空=全部）', '1-3,5', '1-3,5');
    const sInfo = el('p', 'note');
    sPick.files.onchange = async list => {
      sPick.setName(list.length ? list[0].name : '还没选文件');
      if (!list.length) return;
      try {
        const P = await pdfBits();
        const d = await P.PDFDocument.load(await readBytes(list[0]), { ignoreEncryption: true });
        sInfo.textContent = '这个 PDF 共 ' + d.getPageCount() + ' 页';
      } catch (e) { sInfo.textContent = '⚠ 读不了：' + e.message; }
    };
    const extractBtn = btn('提取成一新 PDF', async () => {
      const f = sPick.files.list[0];
      if (!f) { sInfo.textContent = '先选一个 PDF'; return; }
      try {
        const P = await pdfBits();
        const src = await P.PDFDocument.load(await readBytes(f), { ignoreEncryption: true });
        const total = src.getPageCount();
        const idx = rangeIn.input.value.trim() ? parsePages(rangeIn.input.value, total) : Array.from({ length: total }, (_, i) => i);
        if (!idx.length) { sInfo.textContent = '页范围解析出来是空的（总页数 ' + total + '）'; return; }
        const out = await P.PDFDocument.create();
        const pages = await out.copyPages(src, idx);
        pages.forEach(p => out.addPage(p));
        await pdfSave(out, '提取_' + idx.length + '页.pdf');
        sInfo.textContent = '提取了 ' + idx.length + ' 页：' + idx.map(i => i + 1).join(',');
      } catch (e) { sInfo.textContent = '⚠ ' + e.message; }
    }, 'primary');
    const splitBtn = btn('每页拆开打包 zip', async () => {
      const f = sPick.files.list[0];
      if (!f) { sInfo.textContent = '先选一个 PDF'; return; }
      try {
        const P = await pdfBits();
        const bytes = await readBytes(f);
        const src = await P.PDFDocument.load(bytes, { ignoreEncryption: true });
        const total = src.getPageCount();
        sInfo.textContent = '正在拆 ' + total + ' 页…';
        const out = [];
        for (let i = 0; i < total; i++) {
          const d = await P.PDFDocument.load(bytes, { ignoreEncryption: true });
          const one = await P.PDFDocument.create();
          const ps = await one.copyPages(d, [i]);
          ps.forEach(p => one.addPage(p));
          out.push({ name: 'p' + String(i + 1).padStart(3, '0') + '.pdf', data: await one.save() });
        }
        saveBlob('拆页_' + out.length + '页.zip', await zipStore(out).arrayBuffer());
        sInfo.textContent = '拆好了，' + out.length + ' 个单页 PDF 在 zip 里';
      } catch (e) { sInfo.textContent = '⚠ ' + e.message; }
    }, 'ghost');

    /* --- 3 图片转 PDF --- */
    const iPick = filePick('image/*', true, '选择图片（可多选，按选择顺序排页）');
    const paperSel = selectField('纸张', [
      { value: 'a4p', label: 'A4 纵向（210×297）' },
      { value: 'a4l', label: 'A4 横向（297×210）' },
      { value: 'fit', label: '页面跟随图片原尺寸（不缩放）' }
    ], 'a4p');
    const marginIn = textField('页边距（毫米）', '10', '10', 'number');
    const iInfo = el('p', 'note');
    iPick.files.onchange = list => iPick.setName(list.length ? list.length + ' 张图片' : '还没选文件');
    const iBtn = btn('生成 PDF 并下载', async () => {
      const fs = iPick.files.list;
      if (!fs.length) { iInfo.textContent = '先选图片'; return; }
      try {
        const P = await pdfBits();
        const doc = await P.PDFDocument.create();
        const MM = 72 / 25.4;
        const mg = Math.max(0, Math.min(40, parseFloat(marginIn.input.value) || 0)) * MM;
        for (const f of fs) {
          const bytes = await readBytes(f);
          let img;
          if (/\.png$/i.test(f.name) || f.type === 'image/png') img = await doc.embedPng(bytes);
          else {
            try { img = await doc.embedJpg(bytes); }
            catch (e) {
              /* 不是 JPEG 也不是 PNG：先用 canvas 转一遍 PNG */
              const bmp = await createImageBitmap(new Blob([bytes], { type: f.type || 'image/jpeg' }));
              const c = document.createElement('canvas');
              c.width = bmp.width; c.height = bmp.height;
              c.getContext('2d').drawImage(bmp, 0, 0);
              img = await doc.embedPng(await blobBytes(c, 'image/png'));
            }
          }
          let pw, ph;
          if (paperSel.sel.value === 'fit') { pw = img.width + mg * 2; ph = img.height + mg * 2; }
          else if (paperSel.sel.value === 'a4l') { pw = 297 * MM; ph = 210 * MM; }
          else { pw = 210 * MM; ph = 297 * MM; }
          const page = doc.addPage([pw, ph]);
          const aw = pw - mg * 2, ah = ph - mg * 2;
          const k = Math.min(aw / img.width, ah / img.height);
          const w = img.width * k, h = img.height * k;
          page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
        await pdfSave(doc, '图片转PDF_' + fs.length + '页.pdf');
        iInfo.textContent = '生成好了：' + fs.length + ' 页';
      } catch (e) { iInfo.textContent = '⚠ ' + e.message; }
    }, 'primary');

    /* --- 4 文字水印 --- */
    const wPick = filePick('application/pdf,.pdf', false, '选择 PDF');
    const wText = textField('水印文字', '内部资料 请勿外传', '内部资料 请勿外传');
    const wSize = textField('字号（占页宽百分比）', '8', '8', 'number');
    const wAlpha = textField('不透明度（0.05–1）', '0.14', '0.14', 'number');
    const wAngle = textField('角度（度）', '35', '35', 'number');
    const wColor = textField('颜色', '#888888', '#888888');
    const wInfo = el('p', 'note');
    wPick.files.onchange = list => wPick.setName(list.length ? list[0].name : '还没选文件');
    const wBtn = btn('打上水印并下载', async () => {
      const f = wPick.files.list[0];
      if (!f) { wInfo.textContent = '先选一个 PDF'; return; }
      try {
        const P = await pdfBits();
        const doc = await P.PDFDocument.load(await readBytes(f), { ignoreEncryption: true });
        /* 中文无法用内置 Helvetica，先用 canvas 把文字画成图再贴 */
        const txt = wText.input.value || '水印';
        const tmp = document.createElement('canvas');
        const f0 = tmp.getContext('2d');
        const fs = 64;
        f0.font = '700 ' + fs + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        const tw = f0.measureText(txt).width;
        tmp.width = Math.ceil(tw + 24);
        tmp.height = fs * 1.5;
        const c = tmp.getContext('2d');
        c.font = '700 ' + fs + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        c.fillStyle = wColor.input.value || '#888';
        c.textBaseline = 'middle';
        c.fillText(txt, 12, tmp.height / 2);
        const img = await doc.embedPng(await blobBytes(tmp, 'image/png'));
        const alpha = Math.max(0.02, Math.min(1, parseFloat(wAlpha.input.value) || 0.14));
        const pct = Math.max(1, Math.min(40, parseFloat(wSize.input.value) || 8)) / 100;
        const ang = (parseFloat(wAngle.input.value) || 0);
        const pages = doc.getPages();
        pages.forEach(p => {
          const w = p.getWidth(), h = p.getHeight();
          const dw = w * Math.max(pct, 8 * 0.055);
          const dh = dw * (img.height / img.width);
          const stepX = dw * 1.25, stepY = dh * 2.4;
          for (let y = -h * 0.2; y < h * 1.2; y += stepY) {
            for (let x = -w * 0.2; x < w * 1.2; x += stepX) {
              p.drawImage(img, {
                x: x, y: y, width: dw, height: dh, opacity: alpha,
                rotate: P.degrees(ang)
              });
            }
          }
        });
        await pdfSave(doc, '加水印_' + (f.name || 'out.pdf'));
        wInfo.textContent = '打好了：' + pages.length + ' 页都铺了水印（斜向平铺，改「字号」和「不透明度」能调疏密）';
      } catch (e) { wInfo.textContent = '⚠ ' + e.message; }
    }, 'primary');

    root.append(
      TT.lab('⓪ 预览（自带阅读器；手机可加载 pdf.js 渲染，文件不上传）'),
      /* 翻页控件放在阅读器上面：560px 高的窗口如果控件在下面，翻页得先滚一大段 */
      vPick.wrap, vPick.dz, vPick.pick, vInfo, vNavRow, btns(vOpen, vJsb, vNative, vBig), vFrame, vBox, vHint,
      el('div', 'sep'),
      TT.lab('① 多个 PDF 合并成一个'),
      mPick.wrap, mPick.dz, mPick.pick, btns(mBtn), mInfo,
      el('div', 'sep'),
      TT.lab('② 按页提取 / 每页拆开'),
      sPick.wrap, sPick.dz, sPick.pick, row(rangeIn), btns(extractBtn, splitBtn), sInfo,
      el('div', 'sep'),
      TT.lab('③ 图片转 PDF'),
      iPick.wrap, iPick.dz, iPick.pick, row(paperSel, marginIn), btns(iBtn), iInfo,
      el('div', 'sep'),
      TT.lab('④ 给 PDF 加文字水印'),
      wPick.wrap, wPick.dz, wPick.pick, row(wText, wSize), row(wAlpha, wAngle, wColor), btns(wBtn), wInfo,
      note('全流程在浏览器里跑（pdf-lib 已内联进页面），文件不上传。<br>'
        + '合并顺序就是你在选择框里点选的顺序；想调顺序重新选一遍即可。<br>'
        + '水印是先把文字画成图再平铺贴到每页上，所以中文没问题，<strong>但它只是视觉层</strong>——用 PDF 编辑器仍可删掉；要防篡改得用专业工具加数字签名/权限。<br>'
        + '做不了的两件事也说明白：<strong>PDF 加密／去密码</strong>（pdf-lib 不支持）、<strong>PDF 转图片</strong>（要 pdf.js 渲染，没引入）。扫描件想转图，用系统截图或打印成图片替代。<br>'
        + '⓪ 预览有两条路：桌面默认用<strong>浏览器自带阅读器</strong>（iframe + blob 本地地址），零下载、体验最好，翻页靠地址里的 <code>#page=N</code>；'
        + '<strong>手机浏览器基本都不内嵌 PDF</strong>（安卓 Chrome 一片空白、iOS 只画第一页），所以手机上选完文件会先问你一句：要不要下 pdf.js（约 1.6MB，只下一次）在页面里画出来。'
        + '选了就记住，之后直接走 pdf.js；不想下也能点「新窗口打开」交给系统阅读器。桌面上想手动切也随时点「改用 pdf.js 渲染」。'));
  }

  /* ---------- 学习闪卡（SM-2 间隔重复，本地存，含复习记录） ---------- */
  function flashcardUI(root) {
    const KEY = 'tools.flashcard.v1';
    const DAY = 86400000;
    const GRADE = [
      { g: 1, label: '忘了', cls: 'ghost' },
      { g: 3, label: '有点难', cls: 'ghost' },
      { g: 4, label: '记住了', cls: 'primary' },
      { g: 5, label: '太简单', cls: 'ghost' }
    ];
    function load() {
      try {
        const d = JSON.parse(localStorage.getItem(KEY) || '{}');
        return { cards: Array.isArray(d.cards) ? d.cards : [], log: Array.isArray(d.log) ? d.log : [] };
      } catch (e) { return { cards: [], log: [] }; }
    }
    let db = load();
    function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
    function today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

    const stat = el('p', 'note');
    const front = area('正面（问题）', '例如：CGCS2000 3 度带第 39 带的中央子午线是多少？', 2);
    const back = area('背面（答案）', '例如：117°E', 2);
    const listBox = el('div');
    const reviewBox = el('div');
    const logBox = el('div');
    const ioBox = area('备份 / 迁移数据（JSON，可复制保存）', '点「导出」生成，粘回来点「导入」', 4);

    let queue = [], cur = null, revealed = false;

    function refreshStat() {
      const t = today0();
      const due = db.cards.filter(c => c.due <= Date.now()).length;
      const learned = db.cards.filter(c => c.interval >= 21).length;
      stat.textContent = '共 ' + db.cards.length + ' 张　今天到期 ' + due + ' 张　已进长期记忆（间隔 ≥21 天）' + learned + ' 张　累计复习 ' + db.log.length + ' 次';
    }

    function refreshList() {
      listBox.textContent = '';
      if (!db.cards.length) { listBox.append(el('p', 'note', '还没有卡片。上面填正面背面，点「添加」。')); return; }
      const rows = db.cards.slice().sort((a, b) => a.due - b.due).slice(0, 30).map((c, i) => {
        const d = Math.round((c.due - Date.now()) / DAY);
        return [
          String(i + 1),
          c.front.length > 40 ? c.front.slice(0, 40) + '…' : c.front,
          c.interval + ' 天',
          d <= 0 ? '现在' : d + ' 天后'
        ];
      });
      const t = table(['#', '正面', '间隔', '下次'], rows, [0, 2, 3]);
      const del = btn('清空全部卡片', () => {
        if (!confirm('确认删掉全部 ' + db.cards.length + ' 张卡片？复习记录也会一起清掉。')) return;
        db = { cards: [], log: [] };
        save(); refreshAll();
      }, 'ghost');
      listBox.append(t, el('br'), btns(del));
    }

    function refreshReview() {
      reviewBox.textContent = '';
      const t = today0();
      const dueCards = db.cards.filter(c => c.due <= Date.now());
      if (!db.cards.length) { reviewBox.append(el('p', 'note', '先添加几张卡片再复习。')); return; }
      if (!cur) {
        reviewBox.append(el('p', 'note', '今天到期 ' + dueCards.length + ' 张，点开始按 SM-2 抽卡。'
          + (dueCards.length ? '' : '（都复习过了，硬要练可以点「随便抽一张」）')));
        reviewBox.append(btns(
          btn('开始复习（' + dueCards.length + '）', () => startReview(false), 'primary'),
          btn('随便抽一张', () => startReview(true), 'ghost')
        ));
        return;
      }
      const cardEl = el('div');
      cardEl.style.cssText = 'border:1.5px solid var(--line);border-radius:16px;padding:20px 18px;background:#fff;min-height:110px';
      cardEl.append(el('div', 'note', '正面'));
      const q = el('div');
      q.style.cssText = 'font-size:19px;line-height:1.6;margin:6px 0 4px;white-space:pre-wrap';
      q.textContent = cur.front;
      cardEl.append(q);
      if (revealed) {
        cardEl.append(el('div', 'note', '答案'));
        const a = el('div');
        a.style.cssText = 'font-size:17px;line-height:1.7;white-space:pre-wrap;color:#4a4a48';
        a.textContent = cur.back;
        cardEl.append(a);
      }
      reviewBox.append(cardEl);
      if (!revealed) {
        reviewBox.append(btns(btn('显示答案', () => { revealed = true; refreshReview(); }, 'primary')));
      } else {
        reviewBox.append(el('p', 'note', '评一下这张：忘了 → 明天再来；有点难 → 短间隔；记住了 / 太简单 → 拉长间隔'));
        const bar = el('div', 'btns');
        GRADE.forEach(x => bar.append(btn(x.label, () => grade(x.g), x.cls)));
        reviewBox.append(bar);
        reviewBox.append(btns(btn('跳过这张', () => { cur = null; revealed = false; refreshReview(); }, 'ghost')));
      }
      reviewBox.append(el('p', 'note', '剩余 ' + queue.length + ' 张'));
    }

    function startReview(any) {
      const t = Date.now();
      queue = db.cards.filter(c => any || c.due <= t).slice();
      queue.sort((a, b) => a.due - b.due || Math.random() - 0.5);
      cur = queue.shift() || null;
      revealed = false;
      refreshReview();
    }

    function grade(g) {
      if (!cur) return;
      const t = Date.now();
      let ef = cur.ease || 2.5;
      ef = Math.max(1.3, ef + (0.1 - (5 - g) * (0.08 + (5 - g) * 0.02)));
      let reps = cur.reps || 0, interval;
      if (g < 3) { reps = 0; interval = 1; }
      else {
        reps += 1;
        interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round((cur.interval || 1) * ef);
      }
      cur.ease = ef;
      cur.reps = reps;
      cur.interval = interval;
      cur.due = Date.now() + interval * DAY;
      cur.last = Date.now();
      db.log.unshift({ t: t, front: cur.front.slice(0, 30), g: g, iv: interval });
      db.log = db.log.slice(0, 500);
      save();
      cur = queue.shift() || null;
      revealed = false;
      refreshAll();
    }

    function refreshLog() {
      logBox.textContent = '';
      if (!db.log.length) { logBox.append(el('p', 'note', '复习记录会出现在这里（存在本机，最多留 500 条）。')); return; }
      const rows = db.log.slice(0, 12).map(l => {
        const d = new Date(l.t);
        const p = n => String(n).padStart(2, '0');
        return [d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()),
          l.front, GRADE.find(x => x.g === l.g).label, l.iv + ' 天'];
      });
      logBox.append(table(['时间', '卡片', '评价', '新间隔'], rows, [0, 2, 3]));
    }

    function refreshAll() { refreshStat(); refreshList(); refreshReview(); refreshLog(); }

    const addBtn = btn('添加卡片', () => {
      const f = front.ta.value.trim(), b = back.ta.value.trim();
      if (!f || !b) { TT.flash(stat, '正面和背面都要填'); return; }
      db.cards.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), front: f, back: b, ease: 2.5, reps: 0, interval: 0, due: Date.now(), created: Date.now() });
      save();
      front.ta.value = '';
      back.ta.value = '';
      refreshAll();
      TT.flash(stat, '加好了，共 ' + db.cards.length + ' 张');
    }, 'primary');

    const batchBtn = btn('批量导入（每行「正面;背面」）', () => {
      const txt = front.ta.value.trim();
      if (!txt) { TT.flash(stat, '把每行内容先贴到正面框里'); return; }
      let n = 0;
      txt.split('\n').forEach(line => {
        const i = line.indexOf(';');
        if (i < 1) return;
        const f = line.slice(0, i).trim(), b = line.slice(i + 1).trim();
        if (!f || !b) return;
        db.cards.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), front: f, back: b, ease: 2.5, reps: 0, interval: 0, due: Date.now(), created: Date.now() });
        n++;
      });
      if (!n) { TT.flash(stat, '没解析出行，格式是「正面;背面」'); return; }
      save();
      front.ta.value = '';
      refreshAll();
      TT.flash(stat, '导入 ' + n + ' 张');
    }, 'ghost');

    const expBtn = btn('导出 JSON', () => {
      ioBox.ta.value = JSON.stringify(db, null, 1);
      TT.flash(stat, '已生成在下面框里，复制保存即可');
    }, 'ghost');

    const impBtn = btn('导入 JSON（合并）', () => {
      try {
        const d = JSON.parse(ioBox.ta.value);
        if (!Array.isArray(d.cards)) throw new Error('没有 cards 字段');
        let n = 0;
        d.cards.forEach(c => {
          if (!c.front || !c.back) return;
          db.cards.push(Object.assign({ ease: 2.5, reps: 0, interval: 0, due: Date.now() }, c));
          n++;
        });
        if (Array.isArray(d.log)) db.log = db.log.concat(d.log).slice(0, 500);
        save();
        refreshAll();
        TT.flash(stat, '合并导入 ' + n + ' 张');
      } catch (e) { TT.flash(stat, '导入失败：' + e.message); }
    }, 'ghost');

    root.append(stat, el('div', 'sep'), row(front, back), btns(addBtn, batchBtn),
      el('div', 'sep'), TT.lab('复习'), reviewBox,
      el('div', 'sep'), TT.lab('卡片列表（按到期时间，最多显示 30 条）'), listBox,
      el('div', 'sep'), TT.lab('复习记录'), logBox,
      el('div', 'sep'), TT.lab('备份迁移'), ioBox, btns(expBtn, impBtn),
      note('调度用的是 SM-2：忘了→明天重来；有点难→1 天；记住了→1→6→按难易系数翻倍；太简单→系数涨得更快。'
        + '间隔到 21 天就算「进长期记忆」。<br>卡片和复习记录都存在<b>这台设备的浏览器</b>里（localStorage），换设备或清缓存会丢，所以重要内容记得导出 JSON 备份。<br>'
        + '为了不打断节奏，复习时也支持键盘：空格显示答案，1/2/3/4 对应四个评价。'));
    refreshAll();

    /* 键盘快捷键，只在闪卡页激活 */
    function onKey(e) {
      if (!document.body.contains(reviewBox)) { document.removeEventListener('keydown', onKey); return; }
      if (/input|textarea/i.test((e.target.tagName || ''))) return;
      if (!cur) return;
      if (!revealed && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); revealed = true; refreshReview(); return; }
      if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        grade(GRADE[+e.key - 1].g);
      }
    }
    document.addEventListener('keydown', onKey);
  }


  /* ---------- 图片 EXIF 查看与去元数据 ---------- */
  const EXIF_TAGS = {
    0x010F: '相机品牌', 0x0110: '机型', 0x0131: '软件', 0x0132: '修改时间', 0x0112: '方向',
    0x9003: '拍摄时间', 0x9004: '数字化时间', 0x829A: '快门', 0x829D: '光圈', 0x8827: 'ISO',
    0x920A: '焦距', 0xA434: '镜头', 0x9291: '秒以下时间', 0xA002: '像素宽', 0xA003: '像素高'
  };
  const GPS_TAGS = { 0x0000: 'GPS 版本', 0x0001: '纬度参考', 0x0002: '纬度', 0x0003: '经度参考', 0x0004: '经度', 0x0005: '海拔参考', 0x0006: '海拔' };

  function jpegSegs(u8) {
    const segs = [];
    if (u8[0] !== 0xFF || u8[1] !== 0xD8) return null;
    let i = 2;
    while (i < u8.length - 1) {
      if (u8[i] !== 0xFF) { i++; continue; }
      const m = u8[i + 1];
      if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
      if (m === 0xD9) { segs.push({ marker: m, start: i, len: 2, dataStart: i + 2, dataLen: 0 }); break; }
      const len = (u8[i + 2] << 8) | u8[i + 3];
      segs.push({ marker: m, start: i, len: len + 2, dataStart: i + 4, dataLen: len - 2 });
      if (m === 0xDA) break;              /* 扫描数据开始，后面按字节流处理 */
      i += len + 2;
    }
    return segs;
  }

  function exifParse(u8, off) {
    /* off 指向 TIFF 头（"Exif\0\0" 之后），所有内部偏移都相对它 */
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const le = dv.getUint16(off) === 0x4949;
    const g2 = o => dv.getUint16(off + o, le);
    const g4 = o => dv.getUint32(off + o, le);
    const out = [];
    if (g2(2) !== 0x002A) return out;
    const TYPES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
    function readValue(e, type, cnt) {
      const unit = TYPES[type] || 1;
      const dataOff = unit * cnt <= 4 ? e + 8 : g4(e + 8);
      if (type === 2) {
        let str = '';
        for (let c = 0; c < cnt; c++) { const ch = dv.getUint8(off + dataOff + c); if (ch) str += String.fromCharCode(ch); }
        return str.trim();
      }
      if (type === 3) return String(g2(dataOff));
      if (type === 4) return String(g4(dataOff));
      if (type === 5 || type === 10) {
        const rat = k => {
          const num = type === 5 ? dv.getUint32(off + dataOff + k * 8, le) : dv.getInt32(off + dataOff + k * 8, le);
          const den = type === 5 ? dv.getUint32(off + dataOff + k * 8 + 4, le) : dv.getInt32(off + dataOff + k * 8 + 4, le);
          return den ? num / den : 0;
        };
        if (cnt === 3) {
          const d = rat(0), m = rat(1), s = rat(2);
          return d.toFixed(0) + '°' + m.toFixed(0) + '′' + s.toFixed(2) + '″（' + (d + m / 60 + s / 3600).toFixed(6) + '）';
        }
        const v = rat(0);
        return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(2);
      }
      return '(' + type + ')';
    }
    const readIfd = (addr, dict, prefix) => {
      const n = g2(addr);
      let sub = {};
      for (let k = 0; k < n; k++) {
        const e = addr + 2 + k * 12;
        const tag = g2(e), type = g2(e + 2), cnt = g4(e + 4);
        if (tag === 0x8769 || tag === 0x8825) { sub[tag] = g4(e + 8); continue; }
        const name = dict[tag];
        if (!name) continue;
        let val = '';
        try { val = readValue(e, type, cnt); } catch (err) { val = '解析失败'; }
        if (val !== '') out.push({ k: prefix + name, v: val, tag: tag, group: prefix || 'Exif' });
      }
      return sub;
    };
    const sub0 = readIfd(g4(4), EXIF_TAGS, '');
    if (sub0[0x8769]) readIfd(sub0[0x8769], EXIF_TAGS, '');
    if (sub0[0x8825]) readIfd(sub0[0x8825], GPS_TAGS, 'GPS ');
    return out;
  }

  function dmsToDeg(list, ref) {
    if (!list || list.length < 3) return null;
    const v = (+list[0] || 0) + (+list[1] || 0) / 60 + (+list[2] || 0) / 3600;
    return (ref === 'S' || ref === 'W') ? -v : v;
  }

  function exifUI(root) {
    const fp = filePick('image/jpeg,image/*', true, '选择照片（JPG 才有 EXIF，PNG 一般没有）');
    const box = el('div');
    const info = el('p', 'note', '选几张手机拍的照片，这里会列出里面藏了哪些信息。');

    function cleanJpeg(u8) {
      const segs = jpegSegs(u8);
      if (!segs) return null;
      const parts = [new Uint8Array([0xFF, 0xD8])];
      for (const s of segs) {
        if (s.marker === 0xD9) break;
        if (s.marker >= 0xE1 && s.marker <= 0xEF) continue;   /* APP1..APP15 全丢：EXIF/XMP/厂商私有都在这 */
        parts.push(u8.subarray(s.start, s.start + s.len));
        if (s.marker === 0xDA) {
          /* 扫描数据一直到文件末尾（去掉尾部 EOI 重复无所谓） */
          parts.push(u8.subarray(s.start + s.len));
          break;
        }
      }
      /* 确保以 EOI 结尾 */
      const last = parts[parts.length - 1];
      if (!(last[last.length - 2] === 0xFF && last[last.length - 1] === 0xD9)) parts.push(new Uint8Array([0xFF, 0xD9]));
      let total = 0;
      parts.forEach(p => total += p.length);
      const out = new Uint8Array(total);
      let o = 0;
      parts.forEach(p => { out.set(p, o); o += p.length; });
      return out;
    }

    async function scan() {
      box.textContent = '';
      const list = fp.files.list;
      if (!list.length) return;
      let totalTags = 0, withGps = 0;
      for (const f of list) {
        const u8 = new Uint8Array(await f.arrayBuffer());
        const segs = jpegSegs(u8);
        const card = el('div');
        card.style.cssText = 'border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:#fff';
        const title = el('b');
        title.textContent = f.name + '　' + (f.size / 1024).toFixed(0) + ' KB';
        card.append(title);
        if (!segs) {
          card.append(el('p', 'note', '不是 JPEG（或是损坏文件），只有 JPG 里的 EXIF 才读得到。'));
          box.append(card);
          continue;
        }
        const app1 = segs.filter(s => s.marker === 0xE1);
        let tags = [];
        app1.forEach(s => {
          const head = String.fromCharCode(...u8.subarray(s.dataStart, s.dataStart + 6));
          if (head === 'Exif\0\0') tags = tags.concat(exifParse(u8, s.dataStart + 6));
        });
        totalTags += tags.length;
        const gpsLat = tags.filter(t => t.tag === 0x0002).map(t => t.v);
        const gpsLon = tags.filter(t => t.tag === 0x0004).map(t => t.v);
        if (gpsLat.length && gpsLon.length) withGps++;
        const rows = tags.map(t => [t.group, t.k, t.v]);
        const hasXmp = app1.some(s => String.fromCharCode(...u8.subarray(s.dataStart, s.dataStart + 8)).indexOf('http://n') === 0);
        const cleaned = cleanJpeg(u8);
        if (tags.length) card.append(table(['组', '字段', '值'], rows, [1, 2]));
        else card.append(el('p', 'note', '没有可读的 EXIF（可能已被处理过，或来自截图）。'));
        card.append(el('p', 'note', 'APP1 段：' + app1.length + ' 个' + (hasXmp ? '（含 XMP）' : '')
          + '　清理后大小 ' + (cleaned ? (cleaned.length / 1024).toFixed(0) + ' KB（省 ' + ((f.size - cleaned.length) / 1024).toFixed(0) + ' KB）' : '—')));
        box.append(card);
      }
      info.textContent = list.length + ' 张里共读到 ' + totalTags + ' 个字段' + (withGps ? '，其中 ' + withGps + ' 张带 GPS 坐标（这个最危险）' : '，没有 GPS 坐标');
    }

    fp.files.onchange = list => {
      fp.setName(list.length ? list.length + ' 张' : '还没选文件');
      scan();
    };

    const cleanBtn = btn('去掉元数据并下载', async () => {
      const list = fp.files.list;
      if (!list.length) { info.textContent = '先选照片'; return; }
      const out = [];
      for (const f of list) {
        const u8 = new Uint8Array(await f.arrayBuffer());
        const c = cleanJpeg(u8);
        if (!c) continue;
        out.push({ name: f.name.replace(/\.[^.]+$/, '') + '_clean.jpg', data: c });
      }
      if (!out.length) { info.textContent = '都不是 JPEG，没得清理'; return; }
      if (out.length === 1) {
        saveBlob(out[0].name, out[0].data, 'image/jpeg');
      } else {
        saveBlob('去元数据_' + out.length + '张.zip', await zipStore(out).arrayBuffer());
      }
      info.textContent = '已导出 ' + out.length + ' 张（EXIF/XMP/GPS 全部丢弃，画质不重编码、像素不动）';
    }, 'primary');

    root.append(fp.wrap, fp.dz, fp.pick, btns(cleanBtn), info, box,
      note('手机拍的照片里通常带：机型、拍摄时间、<b>GPS 经纬度</b>、镜头、有时还有缩略图。发到群里、论坛、二手平台，别人下原图就能读出你在哪拍的。<br>'
        + '这里的清理是「直接删段」而不是重新压缩：把 JPEG 里的 APP1–APP15（EXIF / XMP / 厂商私有）整段拿掉，图像数据原样保留，所以画质零损失、像素零变化。<br>'
        + '顺带说明：微信、微博发图时通常自己会去掉元数据，但邮件附件、网盘链接、论坛原图不会。'));
  }

  /* ---------- 图片拼接（长图 / 对比图 / 网格） ---------- */
  function joinUI(root) {
    const fp = filePick('image/*', true, '选择图片（按选择顺序拼接）');
    const dirSel = selectField('拼接方向', [
      { value: 'v', label: '纵向（上下接，做长图）' },
      { value: 'h', label: '横向（左右接，做对比）' },
      { value: 'g2', label: '2 列网格' },
      { value: 'g3', label: '3 列网格' }
    ], 'v');
    const widthIn = textField('成品宽度（像素，0=按最宽那张）', '0', '0', 'number');
    const gapIn = textField('间距（像素）', '0', '0', 'number');
    const bgIn = textField('背景色', '#ffffff', '#ffffff');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.display = 'none';
    const info = el('p', 'note');
    let bmps = [];

    async function load() {
      bmps = [];
      for (const f of fp.files.list) {
        try { bmps.push(await createImageBitmap(f)); } catch (e) { /* 跳过坏图 */ }
      }
      preview();
    }

    function preview() {
      info.textContent = '';
      if (!bmps.length) { cv.style.display = 'none'; info.textContent = '选几张图，这里出预览'; return; }
      const gap = Math.max(0, Math.min(60, parseInt(gapIn.input.value, 10) || 0));
      const dir = dirSel.sel.value;
      const targetW = Math.max(0, parseInt(widthIn.input.value, 10) || 0);
      const baseW = targetW || Math.max(...bmps.map(b => b.width));
      const cols = dir === 'g2' ? 2 : dir === 'g3' ? 3 : (dir === 'h' ? bmps.length : 1);
      const rows = Math.ceil(bmps.length / cols);
      /* 每格宽度 */
      const cellW = dir === 'v' ? baseW : Math.floor((baseW - gap * (cols - 1)) / cols);
      const sizes = bmps.map(b => {
        if (dir === 'v') return { w: cellW, h: Math.round(b.height * cellW / b.width) };
        if (dir === 'h') {
          const h0 = bmps[0].height;
          return { w: Math.round(b.width * h0 / b.height), h: h0 };
        }
        const h = Math.round(b.height * cellW / b.width);
        return { w: cellW, h: h };
      });
      let W, H;
      if (dir === 'v') { W = cellW; H = sizes.reduce((a, s) => a + s.h, 0) + gap * (sizes.length - 1); }
      else if (dir === 'h') { W = sizes.reduce((a, s) => a + s.w, 0) + gap * (sizes.length - 1); H = sizes[0].h; }
      else {
        const rowH = [];
        for (let r = 0; r < rows; r++) {
          const slice = sizes.slice(r * cols, r * cols + cols);
          rowH.push(Math.max(...slice.map(s => s.h)));
        }
        W = cellW * cols + gap * (cols - 1);
        H = rowH.reduce((a, b) => a + b, 0) + gap * (rows - 1);
      }
      const k = Math.min(1, 1400 / Math.max(W, H));
      cv.width = Math.round(W * k);
      cv.height = Math.round(H * k);
      cv.style.display = '';
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bgIn.input.value || '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      if (dir === 'v') {
        let y = 0;
        bmps.forEach((b, i) => { ctx.drawImage(b, 0, y, sizes[i].w, sizes[i].h); y += sizes[i].h + gap; });
      } else if (dir === 'h') {
        let x = 0;
        bmps.forEach((b, i) => { ctx.drawImage(b, x, 0, sizes[i].w, sizes[i].h); x += sizes[i].w + gap; });
      } else {
        const rowH = [];
        for (let r = 0; r < rows; r++) { const slice = sizes.slice(r * cols, r * cols + cols); rowH.push(Math.max(...slice.map(s => s.h))); }
        let y = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            if (i >= bmps.length) continue;
            const x = c * (cellW + gap);
            const dy = y + (rowH[r] - sizes[i].h) / 2;
            ctx.drawImage(bmps[i], x, dy, sizes[i].w, sizes[i].h);
          }
          y += rowH[r] + gap;
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      info.textContent = bmps.length + ' 张 → 成品 ' + W + '×' + H + ' px（预览缩放到 ' + cv.width + '×' + cv.height + '）';
      cv.dataset.w = W; cv.dataset.h = H;
    }

    fp.files.onchange = list => { fp.setName(list.length ? list.length + ' 张' : '还没选文件'); load(); };
    [dirSel.sel].forEach(s => s.addEventListener('change', preview));
    [widthIn.input, gapIn.input, bgIn.input].forEach(i => i.addEventListener('input', () => { clearTimeout(preview._t); preview._t = setTimeout(preview, 200); }));

    const dl = btn('下载成品图', async () => {
      if (!bmps.length) { info.textContent = '先选图'; return; }
      /* 用原尺寸重画一遍，不放大预览图 */
      const gap = Math.max(0, Math.min(60, parseInt(gapIn.input.value, 10) || 0));
      const dir = dirSel.sel.value;
      const targetW = Math.max(0, parseInt(widthIn.input.value, 10) || 0);
      const baseW = targetW || Math.max(...bmps.map(b => b.width));
      const cols = dir === 'g2' ? 2 : dir === 'g3' ? 3 : (dir === 'h' ? bmps.length : 1);
      const rows = Math.ceil(bmps.length / cols);
      const cellW = dir === 'v' ? baseW : Math.floor((baseW - gap * (cols - 1)) / cols);
      const sizes = bmps.map(b => {
        if (dir === 'v') return { w: cellW, h: Math.round(b.height * cellW / b.width) };
        if (dir === 'h') { const h0 = bmps[0].height; return { w: Math.round(b.width * h0 / b.height), h: h0 }; }
        return { w: cellW, h: Math.round(b.height * cellW / b.width) };
      });
      let W, H;
      if (dir === 'v') { W = cellW; H = sizes.reduce((a, s) => a + s.h, 0) + gap * (sizes.length - 1); }
      else if (dir === 'h') { W = sizes.reduce((a, s) => a + s.w, 0) + gap * (sizes.length - 1); H = sizes[0].h; }
      else {
        const rowH = [];
        for (let r = 0; r < rows; r++) { const slice = sizes.slice(r * cols, r * cols + cols); rowH.push(Math.max(...slice.map(s => s.h))); }
        W = cellW * cols + gap * (cols - 1);
        H = rowH.reduce((a, b) => a + b, 0) + gap * (rows - 1);
      }
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const ctx = out.getContext('2d');
      ctx.fillStyle = bgIn.input.value || '#fff';
      ctx.fillRect(0, 0, W, H);
      if (dir === 'v') { let y = 0; bmps.forEach((b, i) => { ctx.drawImage(b, 0, y, sizes[i].w, sizes[i].h); y += sizes[i].h + gap; }); }
      else if (dir === 'h') { let x = 0; bmps.forEach((b, i) => { ctx.drawImage(b, x, 0, sizes[i].w, sizes[i].h); x += sizes[i].w + gap; }); }
      else {
        const rowH = [];
        for (let r = 0; r < rows; r++) { const slice = sizes.slice(r * cols, r * cols + cols); rowH.push(Math.max(...slice.map(s => s.h))); }
        let y = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            if (i >= bmps.length) continue;
            ctx.drawImage(bmps[i], c * (cellW + gap), y + (rowH[r] - sizes[i].h) / 2, sizes[i].w, sizes[i].h);
          }
          y += rowH[r] + gap;
        }
      }
      const bytes = await blobBytes(out, 'image/png');
      saveBlob('拼接_' + W + 'x' + H + '.png', bytes, 'image/png');
      info.textContent = '已导出 ' + W + '×' + H + ' PNG';
    }, 'primary');

    root.append(fp.wrap, fp.dz, fp.pick, row(dirSel, widthIn), row(gapIn, bgIn), btns(dl), cv, info,
      note('纵向拼接是聊天记录、长截图最常用的做法：宽度自动统一（按最宽那张等比缩放），间距 0 就是无缝长图。<br>'
        + '横向拼接按第一张的高度对齐，适合前后对比图；网格模式按列数自动排，图片高度不一致时垂直居中。<br>'
        + '所有图都在本地 canvas 上画，不上传；成品是 PNG（无损），要小文件可以先存下来再用「图片压缩与缩放」转 JPEG。'));
  }

  /* ---------- 图片打码（马赛克 / 模糊） ---------- */
  function mosaicUI(root) {
    const fp = filePick('image/*', true, '选择图片（第一张用来框选区域）');
    const modeSel = selectField('打码方式', [
      { value: 'mosaic', label: '马赛克（像素块）' },
      { value: 'blur', label: '高斯模糊' },
      { value: 'black', label: '纯色块盖住' }
    ], 'mosaic');
    const sizeIn = textField('块大小 / 模糊半径（像素）', '18', '18', 'number');
    const wrap = el('div');
    wrap.style.cssText = 'position:relative;display:inline-block;max-width:100%';
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.display = 'none';
    cv.style.cursor = 'crosshair';
    cv.style.touchAction = 'none';
    const ghost = document.createElement('canvas');
    ghost.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;max-width:100%';
    ghost.style.display = 'none';
    wrap.append(cv, ghost);
    const info = el('p', 'note', '先选图，然后在图上按住拖出要打码的框，可以框多个。');
    const listBox = el('div');
    let bmp = null, rects = [], drag = null;
    const baseCv = document.createElement('canvas');

    function relRect(r) { return { x: r.x / cv.width, y: r.y / cv.height, w: r.w / cv.width, h: r.h / cv.height }; }

    function paint() {
      if (!bmp) return;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(baseCv, 0, 0, cv.width, cv.height);
      const s = Math.max(2, Math.min(80, parseInt(sizeIn.input.value, 10) || 18));
      const k = baseCv.width / cv.width;
      rects.forEach(r => {
        const x = r.x * k, y = r.y * k, w = r.w * k, h = r.h * k;
        if (modeSel.sel.value === 'mosaic') {
          const bs = Math.max(2, s) / 2;
          const tw = Math.max(1, Math.floor(w / bs)), th = Math.max(1, Math.floor(h / bs));
          const tmp = document.createElement('canvas');
          tmp.width = tw; tmp.height = th;
          const tctx = tmp.getContext('2d');
          tctx.drawImage(baseCv, x, y, w, h, 0, 0, tw, th);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, tw, th, r.x, r.y, r.w, r.h);
          ctx.imageSmoothingEnabled = true;
        } else if (modeSel.sel.value === 'blur') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(r.x, r.y, r.w, r.h);
          ctx.clip();
          ctx.filter = 'blur(' + Math.max(2, s / 2) + 'px)';
          ctx.drawImage(baseCv, 0, 0, cv.width, cv.height);
          ctx.filter = 'none';
          ctx.restore();
        } else {
          ctx.fillStyle = '#1b1917';
          ctx.fillRect(r.x, r.y, r.w, r.h);
        }
      });
      ctx.strokeStyle = 'rgba(208,102,79,.9)';
      ctx.lineWidth = 1.5;
      rects.forEach(r => ctx.strokeRect(r.x, r.y, r.w, r.h));
      if (drag) {
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(drag.x, drag.y, drag.w, drag.h);
        ctx.setLineDash([]);
      }
      listBox.textContent = '已框 ' + rects.length + ' 个区域'
        + (rects.length ? '：' + rects.map(r => Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.w) + '×' + Math.round(r.h)).join('；') : '');
    }

    async function load() {
      rects = [];
      if (!fp.files.list.length) { cv.style.display = 'none'; ghost.style.display = 'none'; info.textContent = '先选图'; return; }
      bmp = await createImageBitmap(fp.files.list[0]);
      const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
      cv.width = Math.round(bmp.width * k);
      cv.height = Math.round(bmp.height * k);
      baseCv.width = bmp.width; baseCv.height = bmp.height;
      baseCv.getContext('2d').drawImage(bmp, 0, 0);
      cv.style.display = '';
      info.textContent = '原图 ' + bmp.width + '×' + bmp.height + '　在图上拖框选区域';
      paint();
    }

    function pos(e) {
      const r = cv.getBoundingClientRect();
      const px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      const py = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      return { x: px * cv.width / r.width, y: py * cv.height / r.height };
    }
    cv.addEventListener('pointerdown', e => { if (!bmp) return; e.preventDefault(); const p = pos(e); drag = { x: p.x, y: p.y, w: 0, h: 0, sx: p.x, sy: p.y }; paint(); });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      e.preventDefault();
      const p = pos(e);
      drag.x = Math.min(drag.sx, p.x); drag.y = Math.min(drag.sy, p.y);
      drag.w = Math.abs(p.x - drag.sx); drag.h = Math.abs(p.y - drag.sy);
      paint();
    });
    window.addEventListener('pointerup', () => {
      if (!drag) return;
      if (drag.w > 4 && drag.h > 4) rects.push(drag);
      drag = null;
      paint();
    });

    const undo = btn('撤销最后一个框', () => { rects.pop(); paint(); }, 'ghost');
    const clear = btn('清空所有框', () => { rects = []; paint(); }, 'ghost');

    const run = btn('按区域打码并下载', async () => {
      const list = fp.files.list;
      if (!list.length) { info.textContent = '先选图'; return; }
      if (!rects.length) { info.textContent = '先在图上拖一个框'; return; }
      const rel = rects.map(relRect);
      const s = Math.max(2, Math.min(80, parseInt(sizeIn.input.value, 10) || 18));
      const out = [];
      for (const f of list) {
        const b = await createImageBitmap(f);
        const c = document.createElement('canvas');
        c.width = b.width; c.height = b.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(b, 0, 0);
        rel.forEach(r => {
          const x = r.x * b.width, y = r.y * b.height, w = r.w * b.width, h = r.h * b.height;
          if (modeSel.sel.value === 'mosaic') {
            const bs = Math.max(2, s * b.width / cv.width);
            const tw = Math.max(1, Math.round(w / bs)), th = Math.max(1, Math.round(h / bs));
            const t = document.createElement('canvas');
            t.width = tw; t.height = th;
            t.getContext('2d').drawImage(c, x, y, w, h, 0, 0, tw, th);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(t, 0, 0, tw, th, x, y, w, h);
            ctx.imageSmoothingEnabled = true;
          } else if (modeSel.sel.value === 'blur') {
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, w, h);
            ctx.clip();
            ctx.filter = 'blur(' + Math.max(2, s * b.width / cv.width / 2) + 'px)';
            ctx.drawImage(c, 0, 0);
            ctx.filter = 'none';
            ctx.restore();
          } else {
            ctx.fillStyle = '#1b1917';
            ctx.fillRect(x, y, w, h);
          }
        });
        const bytes = await blobBytes(c, /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg', 0.92);
        out.push({ name: f.name.replace(/\.[^.]+$/, '') + '_mask' + (/\.png$/i.test(f.name) ? '.png' : '.jpg'), data: bytes });
      }
      if (out.length === 1) saveBlob(out[0].name, out[0].data);
      else saveBlob('打码_' + out.length + '张.zip', await zipStore(out).arrayBuffer());
      info.textContent = '已导出 ' + out.length + ' 张（框选位置按比例套用到所有图，适合同一机位批量处理）';
    }, 'primary');

    fp.files.onchange = list => { fp.setName(list.length ? list.length + ' 张（第一张用来框选）' : '还没选文件'); load(); };
    [modeSel.sel].forEach(x => x.addEventListener('change', paint));
    sizeIn.input.addEventListener('input', paint);

    root.append(fp.wrap, fp.dz, fp.pick, row(modeSel, sizeIn), wrap, btns(run, undo, clear), listBox, info,
      note('马赛克块越大越安全：身份证号、手机号这种，块大小给到 15–25 像素就基本认不出来了；<b>块太小是可以被「反马赛克」算法部分还原的</b>，别图好看。<br>'
        + '模糊模式用的是 canvas 的 blur 滤镜，观感比马赛克柔和，但同一个区域建议把半径调大一点，原理上它也是低通滤波，信息被削弱但没被删除。<br>'
        + '真要彻底，用「纯色块盖住」——信息物理消失，谁都还原不了。<br>'
        + '多张图一起处理时，框选坐标按比例套到每张图上，所以适合同一个机位拍的连拍、同一模板的截图。'));
  }

  /* ---------- 配色与 CSS ---------- */
  function colorUI(root) {
    const fp = filePick('image/*', false, '选一张图取色（也可以直接在下方手填）');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.display = 'none';
    cv.style.borderRadius = '12px';
    cv.style.cursor = 'crosshair';
    const palBox = el('div');
    const info = el('p', 'note', '选张图，点一下就能取到那个像素的颜色；下面还会自动抽一版主色板。');
    const c1 = textField('起始色', '#d0664f', '#d0664f');
    const c2 = textField('结束色', '#f4f1ec', '#f4f1ec');
    const angIn = textField('渐变角度', '135', '135', 'number');
    const gType = selectField('渐变类型', [{ value: 'linear', label: '线性' }, { value: 'radial', label: '径向（中心向外）' }], 'linear');
    const prev = el('div');
    prev.style.cssText = 'height:64px;border-radius:12px;border:1.5px solid var(--line);margin:8px 0';
    const cssOut = area('生成的 CSS', '改上面参数这里会跟着变', 4);

    function hex(r, g, b) { return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); }
    function hsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      let h = 0, s = 0;
      const l = (mx + mn) / 2;
      if (mx !== mn) {
        const d = mx - mn;
        s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
        h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60;
      }
      return Math.round(h) + '°, ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%';
    }
    function lum(r, g, b) {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }

    function chip(r, g, b) {
      const box = el('div');
      box.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:4px;margin:0 10px 10px 0;cursor:pointer';
      const sw = el('div');
      sw.style.cssText = 'width:64px;height:44px;border-radius:10px;border:1px solid rgba(0,0,0,.08);background:' + hex(r, g, b);
      const t = el('div', 'note', hex(r, g, b).toUpperCase());
      t.style.cssText = 'font-size:11px;font-family:ui-monospace,Menlo,monospace';
      box.append(sw, t);
      box.title = 'RGB(' + r + ',' + g + ',' + b + ')　HSL ' + hsl(r, g, b) + '　点击复制 HEX';
      box.addEventListener('click', () => TT.copyText(hex(r, g, b)).then(ok => TT.flash(info, ok ? '已复制 ' + hex(r, g, b) : '复制失败')));
      return box;
    }

    async function loadImg(f) {
      const bmp = await createImageBitmap(f);
      const k = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
      cv.width = Math.round(bmp.width * k);
      cv.height = Math.round(bmp.height * k);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      cv.style.display = '';
      /* 主色板：4 位量化后统计高频桶，取前 8 */
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      const map = new Map();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 40) continue;
        const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
        const o = map.get(key) || { n: 0, r: 0, g: 0, b: 0 };
        o.n++; o.r += d[i]; o.g += d[i + 1]; o.b += d[i + 2];
        map.set(key, o);
      }
      const tops = [...map.values()].sort((a, b) => b.n - a.n).slice(0, 8)
        .map(o => ({ r: Math.round(o.r / o.n), g: Math.round(o.g / o.n), b: Math.round(o.b / o.n), n: o.n }));
      palBox.textContent = '';
      palBox.append(el('p', 'note', '主色板（按面积排序，点色块复制 HEX）：'));
      tops.forEach(o => palBox.append(chip(o.r, o.g, o.b)));
      info.textContent = '图片 ' + bmp.width + '×' + bmp.height + '，点图取色，点色块复制';
    }

    cv.addEventListener('click', e => {
      const r = cv.getBoundingClientRect();
      const x = Math.round((e.clientX - r.left) * cv.width / r.width);
      const y = Math.round((e.clientY - r.top) * cv.height / r.height);
      const d = cv.getContext('2d').getImageData(x, y, 1, 1).data;
      const h = hex(d[0], d[1], d[2]);
      info.textContent = '取到了 ' + h.toUpperCase() + '　RGB(' + d[0] + ',' + d[1] + ',' + d[2] + ')　HSL ' + hsl(d[0], d[1], d[2])
        + '　相对亮度 ' + lum(d[0], d[1], d[2]).toFixed(3);
      TT.copyText(h);
      c1.input.value = h;
      rebuild();
    });

    fp.files.onchange = list => { fp.setName(list.length ? list[0].name : '还没选文件'); if (list.length) loadImg(list[0]); };

    function rebuild() {
      const a = c1.input.value || '#d0664f', b = c2.input.value || '#f4f1ec';
      const ang = parseInt(angIn.input.value, 10) || 0;
      const css = gType.sel.value === 'linear'
        ? 'linear-gradient(' + ang + 'deg, ' + a + ', ' + b + ')'
        : 'radial-gradient(circle, ' + a + ', ' + b + ')';
      prev.style.background = css;
      cssOut.ta.value = 'background: ' + css + ';';
    }
    [c1.input, c2.input, angIn.input].forEach(x => x.addEventListener('input', rebuild));
    gType.sel.addEventListener('change', rebuild);

    const rules = el('div');
    function contrastReport() {
      /* 用所选起始色做正文色，白/黑底各算一遍对比度 */
      const parse = h => {
        const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
        if (!m) return [208, 102, 79];
        const v = parseInt(m[1], 16);
        return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
      };
      const [r, g, b] = parse(c1.input.value);
      const L = lum(r, g, b);
      const ratio = x => (Math.max(x, L) + 0.05) / (Math.min(x, L) + 0.05);
      const rate = v => v >= 7 ? 'AAA' : v >= 4.5 ? 'AA' : v >= 3 ? '只够大字' : '不达标';
      const cw = ratio(lum(255, 255, 255)), cb = ratio(lum(27, 25, 23));
      rules.textContent = '';
      rules.append(table(['前景色配什么底', '对比度', '等级'], [
        ['白底 #ffffff', cw.toFixed(2) + ':1', rate(cw)],
        ['深底 #1b1917', cb.toFixed(2) + ':1', rate(cb)]
      ], [1, 2]));
    }
    c1.input.addEventListener('input', contrastReport);

    root.append(fp.wrap, fp.dz, fp.pick, cv, info, palBox,
      el('div', 'sep'), TT.lab('渐变生成器'), row(c1, c2), row(angIn, gType), prev, cssOut,
      btns(copyBtn(() => cssOut.ta.value)), rules,
      note('取色是直接读 canvas 像素，颜色值就是屏幕上那个点的真实值（PNG 无损，JPEG 会有压缩噪点，取样时可以多点几个位置取平均心里数）。<br>'
        + '主色板用的是 4 位通道量化 + 频率排序，比「取平均色」靠谱：平均色往往是一片灰，主色板能留住画面里真正占面积的那几种颜色。<br>'
        + '对比度按 WCAG 算：≥7:1 是 AAA，≥4.5:1 是 AA（正文），≥3:1 只够大字和图标。做按钮文字时别凭感觉，看这个数。'));
    rebuild();
    contrastReport();
  }

  /* ---------- 二维码识别 ---------- */
  function qrReadUI(root) {
    TT.lib('jsqr').catch(() => {});   /* 1224c：一进来就先下识别引擎，别等到点「识别」才等 250KB */
    const fp = filePick('image/*', true, '选择含二维码的图片（可多选）');
    const camBtn = btn('用摄像头扫', () => startCam(), 'ghost');
    const stopBtn = btn('停掉摄像头', () => stopCam(), 'ghost');
    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    video.style.cssText = 'max-width:100%;border-radius:14px;display:none';
    const box = el('div');
    const info = el('p', 'note');
    let stream = null, timer = null, lastHit = '';

    function kindOf(t) {
      if (/^https?:\/\//i.test(t)) return '网址';
      if (/^WIFI:/i.test(t)) return 'WiFi 配置';
      if (/^BEGIN:VCARD/i.test(t)) return '名片 vCard';
      if (/^mailto:/i.test(t)) return '邮箱';
      if (/^tel:/i.test(t)) return '电话';
      if (/^smsto?:/i.test(t)) return '短信';
      if (/^BEGIN:VEVENT/i.test(t)) return '日历事件';
      if (/^[\d.,\s-]+$/.test(t)) return '数字 / 坐标';
      return '纯文本';
    }

    function showItem(label, text) {
      const card = el('div');
      card.style.cssText = 'border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:#fff';
      const t = el('div', 'note', label + '　识别类型：' + kindOf(text));
      const v = el('div');
      v.style.cssText = 'font-family:ui-monospace,Menlo,monospace;font-size:13px;white-space:pre-wrap;word-break:break-all;margin:6px 0 8px';
      v.textContent = text;
      const bar = el('div', 'btns');
      bar.append(copyBtn(() => text));
      if (/^https?:\/\//i.test(text)) {
        bar.append(btn('打开链接', () => window.open(text, '_blank', 'noopener'), 'ghost'));
      }
      card.append(t, v, bar);
      box.append(card);
    }

    async function scanFiles() {
      const list = fp.files.list;
      box.textContent = '';
      if (!list.length) return;
      try { await TT.lib('jsqr'); } catch (e) { info.textContent = '识别引擎下载失败：' + (e.message || e) + '（检查网络后重试）'; return; }
      if (typeof jsQR !== 'function') { info.textContent = '识别引擎没加载上，刷新页面试试'; return; }
      let hit = 0;
      const c = document.createElement('canvas');
      for (const f of list) {
        const bmp = await createImageBitmap(f);
        const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        c.width = Math.round(bmp.width * k);
        c.height = Math.round(bmp.height * k);
        const ctx = c.getContext('2d');
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        const img = ctx.getImageData(0, 0, c.width, c.height);
        const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
        if (r && r.data) { showItem(f.name, r.data); hit++; }
        else {
          const card = el('div', 'note', f.name + '：没找到二维码（图太糊、码太小或被裁掉一角都会读不出）');
          box.append(card);
        }
      }
      info.textContent = list.length + ' 张里读出 ' + hit + ' 个二维码';
    }

    async function startCam() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        info.textContent = '这个浏览器不支持摄像头，或者页面不在 https / localhost 下';
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = stream;
        video.style.display = '';
        await video.play();
        info.textContent = '摄像头已开，把码对准画面，读到会响一声提示';
        const c = document.createElement('canvas');
        timer = setInterval(() => {
          if (!video.videoWidth) return;
          c.width = video.videoWidth; c.height = video.videoHeight;
          const ctx = c.getContext('2d');
          ctx.drawImage(video, 0, 0);
          const img = ctx.getImageData(0, 0, c.width, c.height);
          const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          if (r && r.data && r.data !== lastHit) {
            lastHit = r.data;
            showItem('摄像头', r.data);
            info.textContent = '扫到了：' + r.data.slice(0, 60);
          }
        }, 260);
      } catch (e) {
        info.textContent = '摄像头打不开：' + e.message + '（权限被拒，或者设备上没有摄像头）';
      }
    }
    function stopCam() {
      if (timer) { clearInterval(timer); timer = null; }
      if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
      video.style.display = 'none';
      info.textContent = '摄像头已关';
    }

    /* 粘贴截图直接识别 */
    window.addEventListener('paste', e => {
      if (!document.body.contains(box)) return;
      const items = [...(e.clipboardData && e.clipboardData.items || [])];
      const img = items.find(i => i.type.startsWith('image/'));
      if (!img) return;
      const f = img.getAsFile();
      if (!f) return;
      fp.files.list = [f];
      fp.setName('来自剪贴板的截图');
      scanFiles();
    });

    fp.files.onchange = list => { fp.setName(list.length ? list.length + ' 张' : '还没选文件'); scanFiles(); };

    root.append(fp.wrap, fp.dz, fp.pick, btns(camBtn, stopBtn), video, info, box,
      note('识别用的是 jsQR（内联在页面里，约 250 KB），图片不会上传。<br>'
        + '读不出来的常见原因：截图被压得太狠（微信发图会压）、码只占画面一小块、反光/变形、只截了半个码。'
        + '可以试试点「用摄像头扫」实时对焦，或者把原图（不是截图）传上来。<br>'
        + '支持反向码（白码黑底）；粘贴板里的截图直接 Ctrl+V 就能识别。WiFi 和 vCard 这类码只显示原文，不会替你自动连网或存联系人。'));
  }

  /* ---------- 二维码美化 ---------- */
  function qrStyleUI(root) {
    const src = area('内容', 'https://web-page.879229764.xyz/tools/index.html', 3);
    src.ta.value = 'https://web-page.879229764.xyz/tools/index.html';
    const ecc = selectField('容错级别（加 LOGO 必须 H）', [
      { value: 'H', label: 'H（30%，可加 LOGO）' }, { value: 'Q', label: 'Q（25%）' },
      { value: 'M', label: 'M（15%）' }, { value: 'L', label: 'L（7%）' }
    ], 'H');
    const dotSel = selectField('码点形状', [
      { value: 'square', label: '方块（最稳）' },
      { value: 'round', label: '圆点' },
      { value: 'soft', label: '圆角方块' }
    ], 'square');
    const c1 = textField('渐变起始色', '#1b1917', '#1b1917');
    const c2 = textField('渐变结束色', '#1b1917', '#1b1917');
    const angIn = textField('渐变角度', '135', '135', 'number');
    const bgIn = textField('背景色', '#ffffff', '#ffffff');
    const pxIn = textField('导出边长（像素）', '720', '720', 'number');
    const logoPct = textField('LOGO 占宽（%，0=不加）', '22', '22', 'number');
    const lPick = filePick('image/*', false, '选择 LOGO 图片');
    const cv = document.createElement('canvas');
    cv.style.maxWidth = '100%';
    cv.style.background = '#fff';
    cv.style.borderRadius = '12px';
    const info = el('p', 'note');
    let logo = null;

    lPick.files.onchange = async list => {
      lPick.setName(list.length ? list[0].name : '还没选 LOGO');
      logo = list.length ? await createImageBitmap(list[0]) : null;
      draw();
    };

    function isFinder(r, c, n) {
      return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    }

    function draw() {
      const text = src.ta.value.trim();
      if (!text) { info.textContent = '写点内容'; return; }
      let q;
      try {
        q = qrcode(0, ecc.sel.value);
        q.addData(text);
        q.make();
      } catch (e) { info.textContent = '内容太长，这个容错级别塞不下：' + e.message; return; }
      const n = q.getModuleCount();
      const total = n + 8;                     /* 上下左右各 4 模块静区 */
      const px = Math.max(240, Math.min(2000, parseInt(pxIn.input.value, 10) || 720));
      const cell = px / total;
      cv.width = px; cv.height = px;
      const ctx = cv.getContext('2d');
      /* 手填的颜色可能不是合法 CSS 色（少个 #、粘成中文、写成 12），
         fillStyle 会静默忽略，但 addColorStop 直接抛错，整个二维码就画不出来。
         所以这里先过一道：认不出就退回默认色。 */
      const okColor = (v, fb) => {
        const t = String(v == null ? '' : v).trim();
        if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) return t;
        if (/^(rgb|rgba|hsl|hsla)\(/i.test(t) || /^(white|black|transparent|red|green|blue)$/i.test(t)) return t;
        return fb;
      };
      ctx.fillStyle = okColor(bgIn.input.value, '#ffffff');
      ctx.fillRect(0, 0, px, px);
      const a = parseInt(angIn.input.value, 10) || 0;
      const rad = a * Math.PI / 180;
      const grd = ctx.createLinearGradient(
        px / 2 - Math.cos(rad) * px / 2, px / 2 - Math.sin(rad) * px / 2,
        px / 2 + Math.cos(rad) * px / 2, px / 2 + Math.sin(rad) * px / 2);
      grd.addColorStop(0, okColor(c1.input.value, '#1b1917'));
      grd.addColorStop(1, okColor(c2.input.value, '#1b1917'));
      ctx.fillStyle = grd;
      const style = dotSel.sel.value;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!q.isDark(r, c)) continue;
          const x = (c + 4) * cell, y = (r + 4) * cell;
          if (style === 'square' || isFinder(r, c, n)) { ctx.fillRect(x, y, cell + 0.4, cell + 0.4); continue; }
          if (style === 'round') {
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.54, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const rr = cell * 0.42;
            ctx.beginPath();
            ctx.moveTo(x + rr, y);
            ctx.arcTo(x + cell, y, x + cell, y + cell, rr);
            ctx.arcTo(x + cell, y + cell, x, y + cell, rr);
            ctx.arcTo(x, y + cell, x, y, rr);
            ctx.arcTo(x, y, x + cell, y, rr);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      const pct = Math.max(0, Math.min(32, parseFloat(logoPct.input.value) || 0)) / 100;
      if (logo && pct > 0) {
        const lw = px * pct, lh = lw * (logo.height / logo.width);
        const pad = Math.max(4, lw * 0.08);
        const x = (px - lw) / 2, y = (px - lh) / 2;
        ctx.fillStyle = bgIn.input.value || '#fff';
        const rr = Math.min(lw, lh) * 0.16;
        ctx.beginPath();
        ctx.moveTo(x - pad + rr, y - pad);
        ctx.arcTo(x + lw + pad, y - pad, x + lw + pad, y + lh + pad, rr);
        ctx.arcTo(x + lw + pad, y + lh + pad, x - pad, y + lh + pad, rr);
        ctx.arcTo(x - pad, y + lh + pad, x - pad, y - pad, rr);
        ctx.arcTo(x - pad, y - pad, x + lw + pad, y - pad, rr);
        ctx.closePath();
        ctx.fill();
        ctx.drawImage(logo, x, y, lw, lh);
      }
      cv.style.width = Math.min(360, px) + 'px';
      info.textContent = '版本 ' + (Math.floor((n - 21) / 4) + 1) + ' · ' + n + '×' + n + ' 模块 · 容错 ' + ecc.sel.value
        + ' · 导出 ' + px + '×' + px + (logo && pct > 0 ? '（带 LOGO）' : '');
    }

    [src.ta, c1.input, c2.input, angIn.input, bgIn.input, pxIn.input, logoPct.input].forEach(x => x.addEventListener('input', () => {
      clearTimeout(draw._t); draw._t = setTimeout(draw, 180);
    }));
    [ecc.sel, dotSel.sel].forEach(s => s.addEventListener('change', draw));

    const dl = btn('下载 PNG', async () => {
      if (!cv.width) return;
      const bytes = await blobBytes(cv, 'image/png');
      saveBlob('二维码_美化_' + cv.width + '.png', bytes, 'image/png');
    }, 'primary');

    root.append(row(src), row(ecc, dotSel), row(c1, c2), row(angIn, bgIn), row(pxIn, logoPct),
      lPick.wrap, lPick.dz, lPick.pick, btns(dl), cv, info,
      note('码点改圆点/圆角之后仍然能扫，但定位角保持方块——三个角一旦变形，很多老手机的扫码库就认不出了。<br>'
        + '加 LOGO 必须用 H 级容错（30% 冗余），LOGO 占宽控制在 22% 以内比较稳，超过 25% 边缘机型容易扫失败。<br>'
        + '渐变色两端尽量保持深色（浅色码点贴近背景就废了），导出前用手机实扫一遍最保险。'));
    draw();
  }

  /* ---------- GIF 制作（图片合成 / 视频截帧） ---------- */
  function medianCut(pix, maxColors) {
    let boxes = [pix];
    while (boxes.length < maxColors) {
      let bi = -1, best = -1, bestCh = 0;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.length < 2) continue;
        let mn = [255, 255, 255], mx = [0, 0, 0];
        for (const p of b) {
          for (let c = 0; c < 3; c++) { if (p[c] < mn[c]) mn[c] = p[c]; if (p[c] > mx[c]) mx[c] = p[c]; }
        }
        let ch = 0, rng = mx[0] - mn[0];
        for (let c = 1; c < 3; c++) if (mx[c] - mn[c] > rng) { rng = mx[c] - mn[c]; ch = c; }
        const score = rng * b.length;
        if (score > best) { best = score; bi = i; bestCh = ch; }
      }
      if (bi < 0) break;
      const b = boxes[bi].slice().sort((x, y) => x[bestCh] - y[bestCh]);
      const mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    return boxes.filter(b => b.length).map(b => {
      let r = 0, g = 0, bl = 0;
      for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; }
      return [Math.round(r / b.length), Math.round(g / b.length), Math.round(bl / b.length)];
    });
  }

  function paletteIndexer(pal) {
    const cache = new Int16Array(4096).fill(-1);
    return (r, g, b) => {
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const hit = cache[key];
      if (hit >= 0) return hit;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < pal.length; i++) {
        const dr = r - pal[i][0], dg = g - pal[i][1], db = b - pal[i][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bd) { bd = d; bi = i; }
      }
      cache[key] = bi;
      return bi;
    };
  }

  function gifUI(root) {
    TT.lib('gif').catch(() => {});    /* 1224c：GIF 编码器按需加载，进工具就开始下 */
    const modeSel = selectField('素材类型', [
      { value: 'img', label: '多张图片合成 GIF' },
      { value: 'vid', label: '从视频里截帧做 GIF' }
    ], 'img');
    /* 图片块 */
    const fp = filePick('image/*', true, '选择图片（按顺序作帧）');
    const imgBox = el('div');
    /* 视频块 */
    const vPick = filePick('video/*', false, '选择视频（MP4 / WebM）');
    const startIn = textField('起始秒', '0', '0', 'number');
    const endIn = textField('结束秒', '3', '3', 'number');
    const nIn = textField('取几帧', '24', '24', 'number');
    const vidBox = el('div');
    /* 公共 */
    const wIn = textField('输出宽度（像素，越大越慢）', '360', '360', 'number');
    const delayIn = textField('每帧停留（毫秒）', '100', '100', 'number');
    const colorSel = selectField('颜色数', [
      { value: '256', label: '256 色（最好看）' },
      { value: '128', label: '128 色（体积小一半）' },
      { value: '64', label: '64 色（最省）' }
    ], '256');
    const loopChk = el('input');
    loopChk.type = 'checkbox';
    loopChk.checked = true;
    const prev = el('div');
    const info = el('p', 'note');
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.style.display = 'none';

    vPick.files.onchange = list => {
      vPick.setName(list.length ? list[0].name : '还没选视频');
      if (list.length) {
        video.src = URL.createObjectURL(list[0]);
        video.load();
        video.onloadedmetadata = () => {
          endIn.input.value = Math.min(3, video.duration).toFixed(1);
          info.textContent = '视频 ' + video.videoWidth + '×' + video.videoHeight + '，时长 ' + video.duration.toFixed(1) + ' 秒';
        };
      }
    };
    modeSel.sel.addEventListener('change', () => {
      const img = modeSel.sel.value === 'img';
      imgBox.style.display = img ? '' : 'none';
      vidBox.style.display = img ? 'none' : '';
    });

    function seek(t) {
      return new Promise(res => {
        const h = () => { video.removeEventListener('seeked', h); res(); };
        video.addEventListener('seeked', h);
        video.currentTime = Math.min(t, Math.max(0, video.duration - 0.02));
      });
    }

    async function framesFromImages(w) {
      const out = [];
      for (const f of fp.files.list) {
        const bmp = await createImageBitmap(f);
        const k = w / bmp.width;
        const c = document.createElement('canvas');
        c.width = w; c.height = Math.max(1, Math.round(bmp.height * k));
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        out.push({ data: c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
      }
      return out;
    }

    async function framesFromVideo(w) {
      const f = vPick.files.list[0];
      if (!f) throw new Error('先选视频');
      const a = Math.max(0, parseFloat(startIn.input.value) || 0);
      const b = Math.max(a + 0.1, parseFloat(endIn.input.value) || 3);
      const cnt = Math.max(2, Math.min(120, parseInt(nIn.input.value, 10) || 24));
      const vw = video.videoWidth, vh = video.videoHeight;
      const k = w / vw;
      const c = document.createElement('canvas');
      c.width = w; c.height = Math.max(1, Math.round(vh * k));
      const ctx = c.getContext('2d');
      const out = [];
      for (let i = 0; i < cnt; i++) {
        const t = a + (b - a) * i / (cnt - 1);
        await seek(t);
        ctx.drawImage(video, 0, 0, c.width, c.height);
        out.push({ data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
        if (i === 0) { prev.textContent = ''; const p = c.cloneNode(); p.getContext('2d').drawImage(c, 0, 0); p.style.maxWidth = '260px'; prev.append(p); }
      }
      return out;
    }

    const goBtn = btn('生成 GIF 并下载', async () => {
      try {
        await TT.lib('gif');
        if (typeof GifWriter !== 'function') { info.textContent = 'GIF 编码器没加载上，刷新页面'; return; }
        const w = Math.max(60, Math.min(800, parseInt(wIn.input.value, 10) || 360));
        info.textContent = '正在取帧…';
        const frames = modeSel.sel.value === 'img' ? await framesFromImages(w) : await framesFromVideo(w);
        if (!frames.length) { info.textContent = '没有可用的帧'; return; }
        const H = Math.max(...frames.map(f => f.h));
        info.textContent = '正在算调色板（' + frames.length + ' 帧）…';
        await new Promise(r => setTimeout(r, 30));
        const maxColors = parseInt(colorSel.sel.value, 10);
        /* 抽样像素做中位切分 */
        const samp = [];
        frames.forEach(f => {
          for (let i = 0; i < f.data.length; i += 4 * 11) {
            if (f.data[i + 3] < 40) continue;
            samp.push([f.data[i], f.data[i + 1], f.data[i + 2]]);
          }
        });
        let pal = medianCut(samp, maxColors);
        if (!pal.length) pal = [[0, 0, 0]];
        /* GIF 调色板要 2 的幂 */
        let size = 2;
        while (size < pal.length) size *= 2;
        while (pal.length < size) pal.push(pal[pal.length - 1]);
        const flat = pal.map(p => (p[0] << 16) | (p[1] << 8) | p[2]);   /* omggif 要打包成 24 位整数 */
        const idx = paletteIndexer(pal);
        const delay = Math.max(2, Math.min(1000, parseInt(delayIn.input.value, 10) || 100)) / 10;
        const buf = new Uint8Array(w * H * frames.length * 2 + 65536);
        const gw = new GifWriter(buf, w, H, { palette: flat, loop: loopChk.checked ? 0 : 1 });
        frames.forEach(f => {
          const px = new Uint8Array(w * H);
          const off = Math.floor((H - f.h) / 2) * w;      /* 高度不一致时垂直居中 */
          for (let y = 0; y < f.h; y++) {
            for (let x = 0; x < w; x++) {
              const s = (y * f.w + x) * 4;
              px[off + y * w + x] = idx(f.data[s], f.data[s + 1], f.data[s + 2]);
            }
          }
          gw.addFrame(0, 0, w, H, px, { delay: delay, disposal: 2 });
        });
        const end = gw.end();
        const gif = buf.subarray(0, end);
        saveBlob('动图_' + frames.length + '帧.gif', gif, 'image/gif');
        info.textContent = '生成好了：' + frames.length + ' 帧 · ' + w + '×' + H + ' · ' + (gif.length / 1024).toFixed(0) + ' KB · 每帧 ' + (delay * 10) + ' ms';
        prev.textContent = '';
        const img = document.createElement('img');
        img.src = URL.createObjectURL(new Blob([gif], { type: 'image/gif' }));
        img.style.maxWidth = '100%';
        img.style.borderRadius = '12px';
        prev.append(img);
      } catch (e) { info.textContent = '⚠ ' + e.message; }
    }, 'primary');

    imgBox.append(fp.wrap, fp.dz, fp.pick);
    vidBox.append(vPick.wrap, vPick.dz, vPick.pick, row(startIn, endIn, nIn));
    vidBox.style.display = 'none';
    root.append(row(modeSel), imgBox, vidBox, video, row(wIn, delayIn), row(colorSel,
      (() => { const l = el('label', 'lab'); l.append(loopChk, document.createTextNode(' 无限循环')); return l; })()),
      btns(goBtn), info, prev,
      note('动图在本地编码（GIF89a + 中位切分调色板 + LZW 压缩），文件不上传。<br>'
        + '体积和「宽度 × 帧数 × 颜色数」成正比：微信表情包那个尺寸（240–360 宽、10–20 帧、128 色）通常几十到几百 KB；'
        + '想要高质量就加宽加帧，代价是文件变大、编码变慢。<br>'
        + '视频截帧是按时间均匀抽帧，起始秒和结束秒框住要的那一段，取几帧大概按「时长×10」估；抽帧要一帧一帧 seek，长视频会比较慢。<br>'
        + 'GIF 只有 256 色、不支持半透明，这三点是格式本身的限制，不是这里做得糙。'));
  }

  /* ---------- SHP / DBF 属性查看 ---------- */
  const SHP_TYPES = {
    0: 'Null', 1: 'Point 点', 3: 'PolyLine 线', 5: 'Polygon 面', 8: 'MultiPoint 多点',
    11: 'PointZ 带高程点', 13: 'PolyLineZ 带高程线', 15: 'PolygonZ 带高程面',
    18: 'MultiPointZ 带高程多点', 21: 'PointM 带测量值点', 23: 'PolyLineM 带测量值线',
    25: 'PolygonM 带测量值面', 31: 'MultiPatch 多面体'
  };
  const DBF_TYPES = { C: '文本', N: '数值', F: '浮点', D: '日期', L: '逻辑', M: '备注', I: '整数', B: '双精度', T: '时间戳' };

  function decodeBytes(u8) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); }
    catch (e) {
      try { return new TextDecoder('gbk').decode(u8); } catch (e2) { return new TextDecoder('utf-8').decode(u8); }
    }
  }

  function parseShp(buf) {
    const dv = new DataView(buf);
    if (dv.getInt32(0) !== 9994) throw new Error('不是 Shapefile（文件头不是 9994）');
    const len = dv.getInt32(24) * 2;
    const type = dv.getInt32(32, true);
    const bbox = [dv.getFloat64(36, true), dv.getFloat64(44, true), dv.getFloat64(52, true), dv.getFloat64(60, true)];
    let p = 100, n = 0;
    const types = {};
    while (p + 8 <= Math.min(len, buf.byteLength)) {
      const clen = dv.getInt32(p + 4) * 2;
      if (clen <= 0 || p + 8 + clen > buf.byteLength) break;
      const st = dv.getInt32(p + 8, true);
      types[st] = (types[st] || 0) + 1;
      n++;
      p += 8 + clen;
    }
    return { len, type, bbox, count: n, types };
  }

  function parseDbf(buf) {
    const dv = new DataView(buf);
    const n = dv.getUint32(4, true);
    const hlen = dv.getUint16(8, true);
    const rlen = dv.getUint16(10, true);
    const fields = [];
    let p = 32;
    const dec = new TextDecoder('latin1');
    while (p + 32 <= hlen && buf.byteLength > p) {
      if (new Uint8Array(buf, p, 1)[0] === 0x0D) break;
      const rawName = new Uint8Array(buf, p, 11);
      let end = rawName.indexOf(0);
      if (end < 0) end = 11;
      const name = decodeBytes(rawName.slice(0, end)).trim();
      const ftype = String.fromCharCode(new Uint8Array(buf, p + 11, 1)[0]);
      const flen = new Uint8Array(buf, p + 16, 1)[0];
      const fdec = new Uint8Array(buf, p + 17, 1)[0];
      if (name) fields.push({ name, type: ftype, len: flen, dec: fdec });
      p += 32;
    }
    const rows = [];
    const base = hlen;
    for (let i = 0; i < n; i++) {
      const off = base + i * rlen;
      if (off + rlen > buf.byteLength) break;
      const del = String.fromCharCode(new Uint8Array(buf, off, 1)[0]);
      let q = off + 1;
      const row = {};
      fields.forEach(f => {
        const cell = new Uint8Array(buf, q, f.len);
        let text = decodeBytes(cell).trim();
        if (f.type === 'N' || f.type === 'F') text = text === '' ? '' : String(Number(text));
        row[f.name] = del === '*' ? '（已删除）' : text;
        q += f.len;
      });
      rows.push(row);
    }
    return { n, fields, rows };
  }

  function shpAttrUI(root) {
    const fp = filePick('.shp,.dbf,.shx,.prj,.cpg', true, '选择 .shp / .dbf（一起选最好）');
    const out = el('div');
    const state = { shp: null, dbf: null, prj: '', name: '' };

    async function readFile(f) {
      return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = () => rej(new Error('读不了 ' + f.name));
        fr.readAsArrayBuffer(f);
      });
    }

    function fmtNum(v) {
      return isFinite(v) ? (Math.abs(v) >= 1e6 || (Math.abs(v) < 1e-4 && v !== 0) ? v.toExponential(6) : String(Number(v.toPrecision(12)))) : String(v);
    }

    function paint() {
      out.textContent = '';
      if (!state.shp && !state.dbf) { out.append(note('选一个 .shp 或 .dbf 看内容。')); return; }
      const head = [];
      if (state.name) head.push(['文件', state.name]);
      if (state.shp) {
        head.push(['几何类型', (SHP_TYPES[state.shp.type] || ('未知 ' + state.shp.type)) + '（shapeType = ' + state.shp.type + '）']);
        head.push(['要素数', String(state.shp.count)]);
        const b = state.shp.bbox;
        head.push(['外包框', fmtNum(b[0]) + ', ' + fmtNum(b[1]) + ' — ' + fmtNum(b[2]) + ', ' + fmtNum(b[3])]);
        const mix = Object.keys(state.shp.types);
        if (mix.length > 1) head.push(['混合类型', mix.map(t => (SHP_TYPES[t] || t) + ' × ' + state.shp.types[t]).join('；')]);
      }
      if (state.dbf) {
        head.push(['属性记录', String(state.dbf.n) + ' 条 / ' + state.dbf.fields.length + ' 个字段']);
      }
      if (state.prj) head.push(['坐标系（.prj）', state.prj]);
      out.append(table(['项', '值'], head, [2]));

      if (state.dbf) {
        out.append(el('div', 'sep'), table(['字段', '类型', '长度', '小数位'],
          state.dbf.fields.map(f => [f.name, (DBF_TYPES[f.type] || f.type) + '（' + f.type + '）', String(f.len), String(f.dec)]), [3, 4]));
        const cols = state.dbf.fields.map(f => f.name);
        const rows = state.dbf.rows.slice(0, 100).map(r => cols.map(c => r[c]));
        out.append(el('div', 'sep'), table(['#'].concat(cols), rows.map((r, i) => [String(i + 1)].concat(r)), cols.map((_, i) => i + 2)));
        if (state.dbf.rows.length > 100) out.append(note('表里只显示前 100 行（共 ' + state.dbf.rows.length + ' 行），导出 CSV 是全部。'));
      }
      if (!state.dbf) out.append(note('只给了 .shp，所以只有几何信息；要把同名 .dbf 一起选上才能看属性表。'));
    }

    async function load(list) {
      out.textContent = '';
      state.shp = state.dbf = null; state.prj = '';
      const files = list || [];
      if (!files.length) { paint(); return; }
      /* 选的是压缩包时给句明话：这里不解压，不然只是静静显示「选一个 .shp」看着像坏了 */
      const zip = files.filter(f => /\.zip$/i.test(f.name));
      if (zip.length) {
        state.name = '';
        out.append(note('选的是压缩包（' + zip.map(f => f.name).join('、') + '）。这个工具不解压：先解开，再把里面的 .shp 和同名 .dbf 一起选上（也可以直接拖进来）。'));
        return;
      }
      if (!files.some(f => /\.(shp|dbf|prj|shx|cpg)$/i.test(f.name))) {
        out.append(note('这些文件都不是 shapefile：要 .shp（几何）和同名 .dbf（属性）。'));
        return;
      }
      state.name = files.map(f => f.name).join(' + ');
      try {
        for (const f of files) {
          const lower = f.name.toLowerCase();
          const buf = await readFile(f);
          if (lower.endsWith('.shp')) state.shp = parseShp(buf);
          else if (lower.endsWith('.dbf')) state.dbf = parseDbf(buf);
          else if (lower.endsWith('.prj')) state.prj = decodeBytes(new Uint8Array(buf)).trim();
        }
      } catch (e) {
        out.append(note('解析失败：' + e.message));
        return;
      }
      paint();
    }

    function toCsv() {
      if (!state.dbf) return '';
      const cols = state.dbf.fields.map(f => f.name);
      const esc = v => {
        const s = String(v == null ? '' : v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      return [cols.join(',')].concat(state.dbf.rows.map(r => cols.map(c => esc(r[c])).join(','))).join('\n');
    }

    fp.files.onchange = load;
    fp.wrap.append(btn('导出属性 CSV', () => {
      const csv = toCsv();
      if (!csv) { flash(out, '没有属性表可导出（缺 .dbf）'); return; }
      TT.download((state.name.replace(/\.[^.]+$/, '') || 'shp') + '-属性.csv', '\ufeff' + csv, 'text/csv');
    }));

    root.append(fp.pick, fp.wrap, fp.dz, out,
      note('全部在本地解析：.shp 读文件头与每条记录的长度（要素数、几何类型、外包框），.dbf 读字段定义和记录值，文本字段先按 UTF-8 解、解不开再按 GBK 解（老数据多是 GBK，不会变乱码）。<br>'
        + '只看不改，也不会动你的文件；要转坐标或转格式用「DWG / DXF 转 SHP」和「坐标系互转」。'));
    paint();
  }

  /* ---------- CSV 快查（筛选 / 去重 / 分组统计） ----------
     面 Excel 里十秒钟的活，网页上以前只能靠「JSON ↔ CSV」来回倒。
     条件写成「金额>1000 且 城市=北京」这种，中文运算符也认，比记语法快。 */
  /* 数字显示：大数用科学计数、去掉浮点尾巴；shpAttrUI 里那个同名函数是局部的，这里给外层补一份 */
  function fmtNum(v) {
    if (!isFinite(v)) return String(v);
    const a = Math.abs(v);
    if (a >= 1e6 || (a > 0 && a < 1e-4)) return v.toExponential(6);
    return String(Number(v.toPrecision(12)));
  }

  function csvNumOf(s) {
    const t = String(s == null ? '' : s).replace(/[,¥$\s]/g, '');
    if (!t || !/^-?\d+(\.\d+)?%?$/.test(t)) return NaN;
    return Number(t.replace('%', ''));
  }

  function csvOneMatch(hdr, row, one) {
    const m = String(one).trim().match(/^(.*?)\s*(>=|<=|!=|<>|==|=|>|<|包含|不含)\s*(.*)$/);
    if (!m) throw new Error('看不懂这句条件：' + one);
    const col = m[1].trim(), op = m[2], val = m[3].trim();
    let idx = hdr.findIndex(h => String(h).trim() === col);
    if (idx < 0) {
      /* 列名写一半也行：模糊命中唯一一列就用它 */
      const hits = hdr.map((h, i) => (String(h).trim() && col.includes(String(h).trim()) ? i : -1)).filter(i => i >= 0);
      if (hits.length !== 1) throw new Error('找不到这一列：' + col);
      idx = hits[0];
    }
    const cell = row[idx] == null ? '' : String(row[idx]);
    if (op === '包含') return cell.includes(val);
    if (op === '不含') return !cell.includes(val);
    const a = csvNumOf(cell), b = csvNumOf(val);
    if (isFinite(a) && isFinite(b)) {
      switch (op) {
        case '>': return a > b;
        case '>=': return a >= b;
        case '<': return a < b;
        case '<=': return a <= b;
        case '=': case '==': return a === b;
        default: return a !== b;
      }
    }
    const x = cell.trim().toLowerCase(), y = val.trim().toLowerCase();
    switch (op) {
      case '=': case '==': return x === y;
      case '!=': case '<>': return x !== y;
      case '>': return x > y;
      case '>=': return x >= y;
      case '<': return x < y;
      case '<=': return x <= y;
    }
    return false;
  }

  function csvFilter(hdr, rows, expr) {
    const ex = String(expr || '').trim();
    if (!ex) return rows;
    const ors = ex.split(/\s+(?:或|或者|\|\||OR|or)\s+/);
    const groups = ors.map(p => p.split(/\s+(?:且|并且|同时|AND|and|&&)\s+/).filter(Boolean));
    return rows.filter(r => groups.some(and => and.every(one => csvOneMatch(hdr, r, one))));
  }

  function csvQueryUI(root) {
    const fp = filePick('.csv,.txt,.tsv,text/csv', false, '选择 CSV 文件');
    const src = area('CSV 内容（第一行当表头；逗号 / 制表符都认）',
      '名称,城市,金额\nA,北京,1200\nB,上海,800', 9);
    src.ta.value = '名称,城市,金额,日期\n一号店,北京,1200,2026-11-03\n二号店,上海,860,2026-11-18\n三号店,北京,2380,2026-12-01\n四号店,北京,2380,2026-12-01\n五号店,深圳,540,2026-12-09\n六号店,上海,1580,2026-12-11';
    const cond = textField('筛选条件（留空 = 全要；支持 且 / 或）', '金额>1000 且 城市=北京', '');
    const dedup = textField('去重依据列（逗号分隔，留空 = 不去重）', '名称,城市', '');
    const grp = textField('分组列（留空 = 不分组）', '城市', '城市');
    const stat = textField('统计列（求和 / 平均 / 最值，得是数字列）', '金额', '金额');
    const out = el('div');
    const info = el('p', 'note');
    const state = { text: '', count: 0 };

    fp.files.onchange = list => {
      const f = list[0];
      if (!f) return;
      fp.setName(f.name + ' · ' + f.size + ' 字节');
      const fr = new FileReader();
      fr.onload = () => {
        const u8 = new Uint8Array(fr.result);
        src.ta.value = decodeBytes ? decodeBytes(u8) : new TextDecoder().decode(u8);
        run();
      };
      fr.readAsArrayBuffer(f);
    };

    function run() {
      out.textContent = '';
      state.text = '';
      state.count = 0;
      const rows = csvParse(src.ta.value.replace(/^\uFEFF/, ''));
      if (rows.length < 2) { info.textContent = '至少要一行表头和一行数据。'; return; }
      const hdr = rows[0].map(h => String(h).trim());
      const body = rows.slice(1).map(r => {
        const o = r.slice(0, hdr.length);
        while (o.length < hdr.length) o.push('');
        return o;
      });
      let kept;
      try { kept = csvFilter(hdr, body, cond.input.value); }
      catch (e) { info.textContent = e.message; return; }

      let uniq = kept, dropped = 0;
      const keys = dedup.input.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
      if (dedup.input.value.trim()) {
        const idxs = keys.map(k => hdr.findIndex(h => h === k));
        const bad = keys.filter((k, i) => idxs[i] < 0);
        if (bad.length) { info.textContent = '去重列里这些名字不存在：' + bad.join('、'); return; }
        const seen = new Set();
        uniq = [];
        kept.forEach(r => {
          const key = idxs.map(i => String(r[i]).trim()).join('\u0001');
          if (seen.has(key)) { dropped++; return; }
          seen.add(key);
          uniq.push(r);
        });
      }

      state.text = csvDump([hdr].concat(uniq));
      state.count = uniq.length;

      info.textContent = '原始 ' + body.length + ' 行 → 筛选后 ' + kept.length + ' 行'
        + (dropped ? ' → 去重后 ' + uniq.length + ' 行（去掉 ' + dropped + ' 行重复）' : '')
        + ' · ' + hdr.length + ' 列';

      const preview = uniq.slice(0, 200);
      out.append(table(hdr, preview, preview.length ? preview[0].map((_, i) => i) : []));
      if (uniq.length > preview.length) out.append(note('表里只画了前 200 行，导出 CSV 是全量。'));

      const gcol = grp.input.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
      if (gcol.length) {
        const gi = gcol.map(k => hdr.findIndex(h => h === k));
        const bad = gcol.filter((k, i) => gi[i] < 0);
        if (bad.length) { out.append(note('分组列里这些名字不存在：' + bad.join('、'))); return; }
        const si = stat.input.value.trim() ? hdr.findIndex(h => h === stat.input.value.trim()) : -1;
        const map = new Map();
        uniq.forEach(r => {
          const key = gi.map(i => String(r[i]).trim()).join(' / ');
          let o = map.get(key);
          if (!o) { o = { key, n: 0, sum: 0, min: Infinity, max: -Infinity, num: 0 }; map.set(key, o); }
          o.n++;
          if (si >= 0) {
            const v = csvNumOf(r[si]);
            if (isFinite(v)) { o.num++; o.sum += v; o.min = Math.min(o.min, v); o.max = Math.max(o.max, v); }
          }
        });
        const list = [...map.values()].sort((a, b) => b.n - a.n);
        const rowsG = list.map(o => [o.key, String(o.n),
          si >= 0 ? (o.num ? fmtNum(o.sum) : '—') : '—',
          si >= 0 ? (o.num ? fmtNum(+(o.sum / o.num).toFixed(6)) : '—') : '—',
          si >= 0 ? (o.num ? fmtNum(o.min) : '—') : '—',
          si >= 0 ? (o.num ? fmtNum(o.max) : '—') : '—']);
        out.append(el('div', 'sep'),
          table(['分组', '行数', '求和', '平均', '最小', '最大'], rowsG, [2, 3, 4, 5]),
          note('按「' + gcol.join(' + ') + '」分组' + (si >= 0 ? '，对「' + hdr[si] + '」做统计（非数字的格子跳过）' : '，只数行数')));
      }
    }

    [cond.input, dedup.input, grp.input, stat.input].forEach(i => i.addEventListener('input', run));
    src.ta.addEventListener('input', run);
    root.append(fp.pick, fp.wrap, fp.dz, src, row(cond), row(dedup, grp, stat),
      btns(btn('查询', run, 'primary'), copyBtn(() => state.text),
        btn('下载结果 CSV', () => download('csv-结果.csv', state.text, 'text/csv;charset=utf-8'), 'ghost')), out, info,
      note('全部在本地算，CSV 不上传。条件写法：<b>金额&gt;1000 且 城市=北京</b>，运算符支持 &gt; &gt;= &lt; &lt;= = != 包含 不含，'
        + '多条件用「且」「或」连；数字列自动按数值比（1200 &gt; 999），文本列按字典序比。<br>'
        + '去重列留空 = 不去重（只影响「整行重复」的统计）；分组和统计可以只填一个。'));
    run();
  }

  /* ---------- JSON → Schema / Mock ---------- */
  /* 样例 → schema 是给后端对齐字段用的；schema / 样例 → mock 数据是给前端解耦用的。
     「JSON 转实体类」只出代码，「JSON ↔ YAML」只管换格式，中间这块一直空着。 */
  function inferSchema(v) {
    if (v === null) return { type: 'null' };
    if (Array.isArray(v)) {
      if (!v.length) return { type: 'array', items: {} };
      let items = inferSchema(v[0]);
      for (let i = 1; i < Math.min(v.length, 20); i++) items = mergeSchema(items, inferSchema(v[i]));
      return { type: 'array', items };
    }
    if (typeof v === 'object') {
      const props = {}, required = [];
      Object.keys(v).forEach(k => { props[k] = inferSchema(v[k]); required.push(k); });
      return { type: 'object', properties: props, required };
    }
    if (typeof v === 'string') {
      const s = { type: 'string' };
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) s.format = 'date-time';
      else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) s.format = 'date';
      else if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(v)) s.format = 'email';
      else if (/^https?:\/\//.test(v)) s.format = 'uri';
      else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) s.format = 'uuid';
      else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) s.format = 'ipv4';
      return s;
    }
    if (typeof v === 'number') return Number.isInteger(v) ? { type: 'integer' } : { type: 'number' };
    if (typeof v === 'boolean') return { type: 'boolean' };
    return {};
  }

  function mergeSchema(a, b) {
    if (!a || !b) return a || b || {};
    if (a.type !== b.type) return {};
    if (a.type === 'object') {
      const props = Object.assign({}, a.properties);
      Object.keys(b.properties || {}).forEach(k => {
        props[k] = props[k] ? mergeSchema(props[k], b.properties[k]) : b.properties[k];
      });
      const required = (a.required || []).filter(k => (b.required || []).includes(k));
      return { type: 'object', properties: props, required };
    }
    if (a.type === 'array') return { type: 'array', items: mergeSchema(a.items || {}, b.items || {}) };
    return a.format === b.format ? a : { type: a.type };
  }

  /* 字段名 → 假数据，中文名也认，免得 mock 出来全是 "string" */
  function mockByKey(key, sch, rnd) {
    const k = String(key || '').toLowerCase();
    const has = arr => arr.some(x => k.includes(x));
    if (has(['email', 'mail', '邮箱'])) return 'user' + Math.floor(rnd() * 900 + 100) + '@example.com';
    if (has(['phone', 'mobile', 'tel', '手机', '电话'])) return '138' + String(Math.floor(rnd() * 1e8)).padStart(8, '0');
    if (has(['url', 'link', '网址', '链接', 'avatar', '头像'])) return 'https://example.com/' + Math.floor(rnd() * 1000) + '.png';
    if (has(['date', '日期']) || (sch && sch.format === 'date')) return '2026-' + String(Math.floor(rnd() * 12) + 1).padStart(2, '0') + '-' + String(Math.floor(rnd() * 28) + 1).padStart(2, '0');
    if (has(['time', '时间', 'createdat', 'updatedat']) || (sch && sch.format === 'date-time')) return '2026-12-22T09:' + String(Math.floor(rnd() * 60)).padStart(2, '0') + ':00+08:00';
    if (has(['name', '姓名', 'nick', '昵称', 'author', 'user'])) return ['张三', '李四', '王五', '赵六'][Math.floor(rnd() * 4)];
    if (has(['city', '城市', 'address', '地址', 'addr'])) return ['北京市朝阳区', '上海市浦东新区', '深圳市南山区'][Math.floor(rnd() * 3)];
    if (has(['title', '标题', 'subject', '标题'])) return '示例标题 ' + Math.floor(rnd() * 90 + 10);
    if (has(['desc', 'remark', 'note', '备注', '说明', 'content', '内容'])) return '这是一段示例文本';
    if (has(['price', 'amount', 'money', '金额', '价格', '单价', 'total'])) return +(rnd() * 1000).toFixed(2);
    if (has(['id', '编号', 'no'])) return Math.floor(rnd() * 9000 + 1000);
    if (has(['count', '数量', 'num', 'qty', 'age', '年龄'])) return Math.floor(rnd() * 50 + 1);
    if (has(['ok', 'valid', 'enabled', 'active', '是否'])) return rnd() > 0.5;
    return null;   /* 交给按类型的兜底 */
  }

  function mockFrom(sch, key, rnd, depth) {
    if ((depth || 0) > 6) return null;
    if (!sch || !sch.type) {
      const g = mockByKey(key, sch, rnd);
      return g == null ? '示例' : g;
    }
    if (sch.type === 'object') {
      const o = {};
      Object.keys(sch.properties || {}).forEach(k => { o[k] = mockFrom(sch.properties[k], k, rnd, (depth || 0) + 1); });
      return o;
    }
    if (sch.type === 'array') {
      const n = 1 + Math.floor(rnd() * 2);
      const out = [];
      for (let i = 0; i < n; i++) out.push(mockFrom(sch.items || {}, key, rnd, (depth || 0) + 1));
      return out;
    }
    const g = mockByKey(key, sch, rnd);
    if (g != null) return g;
    if (sch.type === 'integer') return Math.floor(rnd() * 100);
    if (sch.type === 'number') return +(rnd() * 100).toFixed(2);
    if (sch.type === 'boolean') return rnd() > 0.5;
    if (sch.type === 'null') return null;
    return '示例文本';
  }

  function jsonSchemaUI(root) {
    const src = area('JSON 样例（对象或数组都行，数组会合并前 20 个元素的字段）',
      '{"id":1,"name":"张三","tags":["a"]}', 10);
    src.ta.value = '{\n  "id": 1001,\n  "name": "张三",\n  "email": "zs@example.com",\n  "createdAt": "2026-12-22T09:12:00+08:00",\n  "score": 92.5,\n  "active": true,\n  "tags": ["测量", "外业"],\n  "address": { "city": "北京市朝阳区", "zip": "100020" }\n}';
    const what = selectField('要什么', [
      { value: 'schema', label: 'JSON Schema（draft-07）' },
      { value: 'mock', label: 'Mock 数据（假数据，字段名会挑中文）' }
    ], 'schema');
    const cnt = textField('Mock 条数', '3', '3', 'number');
    const out = outArea('结果', 14);
    const info = el('p', 'note');

    function parse() {
      const t = src.ta.value.trim();
      if (!t) throw new Error('先贴一段 JSON');
      return JSON.parse(t);
    }

    function run() {
      let obj;
      try { obj = parse(); } catch (e) { out.ta.value = ''; info.textContent = '不是合法 JSON：' + e.message; return; }
      const sch = inferSchema(obj);
      if (what.sel.value === 'schema') {
        const s = Object.assign({ $schema: 'http://json-schema.org/draft-07/schema#' }, sch);
        out.ta.value = JSON.stringify(s, null, 2);
        let fields = 0;
        (function walk(x) {
          if (!x) return;
          if (x.type === 'object') Object.keys(x.properties || {}).forEach(k => { fields++; walk(x.properties[k]); });
          if (x.type === 'array') walk(x.items);
        })(sch);
        info.textContent = '字段 ' + fields + ' 个 · 根类型 ' + (sch.type || '未知')
          + (sch.type === 'array' ? '（数组，items 描述元素）' : '');
      } else {
        const n = Math.max(1, Math.min(50, parseInt(cnt.input.value, 10) || 1));
        let seed = 20261222;
        const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        const base = sch.type === 'array' ? (sch.items || {}) : sch;
        const list = [];
        for (let i = 0; i < n; i++) list.push(mockFrom(base, '', rnd, 0));
        out.ta.value = JSON.stringify(n === 1 && sch.type !== 'object' ? list[0] : list, null, 2);
        info.textContent = n + ' 条 · 固定种子，同一段样例每次生成的假数据一样（方便对着写前端）';
      }
    }

    src.ta.addEventListener('input', run);
    what.sel.addEventListener('change', run);
    cnt.input.addEventListener('input', run);
    root.append(src, row(what, cnt), btns(btn('生成', run, 'primary'), copyBtn(() => out.ta.value),
      btn('下载 .json', () => download(what.sel.value === 'schema' ? 'schema.json' : 'mock.json', out.ta.value, 'application/json'), 'ghost')), out, info,
      note('类型推断是启发式的：整数 → integer、带小数 → number、字符串按内容猜 date / date-time / email / uri / uuid / ipv4；'
        + '数组取所有元素合并（字段类型冲突的字段会放宽成 {}，也就是「任意」）。<br>'
        + '生成出来的是<b>骨架</b>：要求「必填」「长度范围」「枚举」这些约束得自己补，工具不从数据里瞎猜业务规则。'));
    run();
  }

  /* ---------- SVG 压缩（去编辑器垃圾） ---------- */
  /* 设计师从 Figma / Illustrator / Inkscape 导出的 SVG，一半体积是 <metadata>、编辑器命名空间和 12 位小数。
     这里只做「确定不改形状」的清理：注释、编辑器私有属性、空白、数字精度。 */
  function svgRoundNums(val, p) {
    return val.replace(/-?\d*\.?\d+(?:[eE][-+]?\d+)?/g, m => {
      const n = Number(m);
      if (!isFinite(n)) return m;
      let s = String(+n.toFixed(p));
      if (s.startsWith('0.')) s = s.slice(1);
      else if (s.startsWith('-0.')) s = '-' + s.slice(2);
      return s;
    });
  }

  function svgMinify(svg, opt) {
    const GEOM = new Set(['d', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
      'width', 'height', 'viewBox', 'transform', 'gradientTransform', 'patternTransform',
      'stroke-width', 'stroke-dasharray', 'font-size', 'offset']);
    let s = String(svg).trim();
    s = s.replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '');
    if (opt.comment) {
      s = s.replace(/<!--[\s\S]*?-->/g, '');
      s = s.replace(/<metadata[\s\S]*?<\/metadata>/gi, '');
      s = s.replace(/<sodipodi:namedview[\s\S]*?(\/>|<\/sodipodi:namedview>)/gi, '');
    }
    if (opt.editor) {
      s = s.replace(/\s+(?:inkscape|sodipodi|sketch|figma|serif|graph|adobe|vectornator):[\w.-]+\s*=\s*"[^"]*"/gi, '');
      s = s.replace(/\s+xmlns:(?:inkscape|sodipodi|sketch|figma|serif|graph|adobe|vectornator)\s*=\s*"[^"]*"/gi, '');
    }
    if (opt.precision >= 0) {
      s = s.replace(/\s([\w:.-]+)\s*=\s*"([^"]*)"/g, (m, name, val) => {
        if (!GEOM.has(name)) return ' ' + name + '="' + val + '"';
        let v = svgRoundNums(val, opt.precision).replace(/\s+/g, ' ').trim();
        if (name === 'd') v = v.replace(/([a-zA-Z])\s+/g, '$1');   /* M 12 34 → M12 34 */
        return ' ' + name + '="' + v + '"';
      });
    }
    if (opt.space && !/xml:space\s*=\s*"preserve"/.test(s)) {
      s = s.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    return s;
  }

  function svgMinUI(root) {
    const fp = filePick('.svg,image/svg+xml', false, '选择 .svg 文件');
    const src = area('SVG 源码', '<svg xmlns="http://www.w3.org/2000/svg">…</svg>', 9);
    src.ta.value = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80">\n  <!-- Illustrator 导出留的注释 -->\n  <metadata>一堆没用的元数据</metadata>\n  <g inkscape:label="图层 1" inkscape:groupmode="layer" id="layer1">\n    <circle cx="60.123456789" cy="40.987654321" r="30.123456" fill="#d0664f" stroke-width="2.0000001"/>\n    <path d="M 10.1234567 70.9876543 L 30.5 20.25 L 55.75 70.5 Z" fill="none" stroke="#1b1917"/>\n  </g>\n</svg>';
    const prec = textField('数字精度（小数位，-1 = 不动）', '2', '2', 'number');
    const c1 = el('input'); c1.type = 'checkbox'; c1.checked = true;
    const l1 = el('label', 'lab'); l1.append(c1, document.createTextNode(' 去注释与 metadata'));
    const c2 = el('input'); c2.type = 'checkbox'; c2.checked = true;
    const l2 = el('label', 'lab'); l2.append(c2, document.createTextNode(' 去编辑器私有属性（inkscape / figma / sketch…）'));
    const c3 = el('input'); c3.type = 'checkbox'; c3.checked = true;
    const l3 = el('label', 'lab'); l3.append(c3, document.createTextNode(' 折叠空白'));
    const out = outArea('压缩后', 9);
    const info = el('p', 'note');
    const prev = el('img');
    prev.style.maxWidth = '100%';
    prev.style.maxHeight = '220px';
    prev.style.display = 'none';
    prev.style.borderRadius = '10px';
    prev.style.background = '#fff';
    prev.style.padding = '8px';
    prev.alt = '预览';
    const state = { url: '' };

    fp.files.onchange = list => {
      const f = list[0];
      if (!f) return;
      fp.setName(f.name + ' · ' + f.size + ' 字节');
      const fr = new FileReader();
      fr.onload = () => { src.ta.value = String(fr.result || ''); run(); };
      fr.readAsText(f);
    };

    function run() {
      const t = src.ta.value.trim();
      if (!t) { out.ta.value = ''; info.textContent = ''; prev.style.display = 'none'; return; }
      let s;
      try {
        s = svgMinify(t, {
          comment: c1.checked,
          editor: c2.checked,
          space: c3.checked,
          precision: isFinite(parseFloat(prec.input.value)) ? Math.max(-1, Math.min(6, parseInt(prec.input.value, 10))) : 2
        });
      } catch (e) { out.ta.value = ''; info.textContent = '压缩失败：' + e.message; return; }
      out.ta.value = s;
      const before = new TextEncoder().encode(t).length;
      const after = new TextEncoder().encode(s).length;
      const pct = before ? (100 - after / before * 100) : 0;
      info.textContent = fmtNum(before) + ' B → ' + fmtNum(after) + ' B · 少了 ' + pct.toFixed(1) + '%'
        + (after > before ? '（变大了：这段本来就没有可删的东西，别存这个版本）' : '');
      if (state.url) URL.revokeObjectURL(state.url);
      state.url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
      prev.src = state.url;
      prev.style.display = '';
    }

    [c1, c2, c3, prec.input].forEach(n => n.addEventListener('change', run));
    prec.input.addEventListener('input', run);
    src.ta.addEventListener('input', run);
    root.append(fp.pick, fp.wrap, fp.dz, src, row(prec, l1, l2, l3),
      btns(btn('压缩', run, 'primary'), copyBtn(() => out.ta.value),
        btn('下载 .svg', () => download('min.svg', out.ta.value, 'image/svg+xml'), 'ghost')), out, info, prev,
      note('只做形状不变的清理：XML 声明 / DOCTYPE / 注释 / metadata / 编辑器命名空间与属性 / 多余空白 / 数字位数。'
        + '数字精度是改形状的：默认 2 位小数，图标类基本看不出，带精细贝塞尔的插画要调高或填 -1。<br>'
        + '不做 path 语法重写（命令合并、相对化那些），那类压缩容易在某些渲染器上翻车，收益也就一两个百分点。'));
    run();
  }

  /* ---------- 二维码批量排版（A4 打印页） ----------
     现有「二维码生成」是逐张看、逐张下；贴设备、贴工位是要整页印出来的，
     所以这里做的是排版：几列几行、每格一行标签、整页 PNG 直接进 Word / 打印。 */
  function qrSheetUI(root) {
    const src = area('内容（每行一张；写「内容,标签」会印一行小字在码下面）',
      'https://example.com/1\nhttps://example.com/2', 6);
    src.ta.value = 'https://web-page.879229764.xyz/tools/index.html,工具箱\n设备 A-01,一号配电箱\n设备 A-02,二号配电箱\n设备 B-07,三层水泵房\nhttps://example.com/巡检表,巡检表\nWIFI:S:Office;T:WPA;P:12345678;,办公 WiFi';
    const grid = selectField('排版（A4 纵向）', [
      { value: '3x4', label: '3 列 × 4 行 · 12 张/页' },
      { value: '4x5', label: '4 列 × 5 行 · 20 张/页' },
      { value: '2x2', label: '2 列 × 2 行 · 4 张大码' },
      { value: '5x6', label: '5 列 × 6 行 · 30 张/页' }
    ], '3x4');
    const ecc = selectField('容错级别', [
      { value: 'L', label: 'L（7%）' }, { value: 'M', label: 'M（15%）' },
      { value: 'Q', label: 'Q（25%）' }, { value: 'H', label: 'H（30%）' }
    ], 'M');
    const cLab = el('input'); cLab.type = 'checkbox'; cLab.checked = true;
    const lLab = el('label', 'lab'); lLab.append(cLab, document.createTextNode(' 码下面印标签'));
    const out = el('div');
    const info = el('p', 'note');
    const state = { items: [], pages: [], cols: 3, rows: 4 };

    /* 一行 = 「内容」或「内容,标签」；内容里本身带逗号（WIFI: 那串）就以最后一个逗号分 */
    function parseItems() {
      const list = [];
      src.ta.value.split(/\r?\n/).forEach(line => {
        const s = line.replace(/\s+$/, '');
        if (!s.trim()) return;
        let text = s.trim(), label = '';
        const m = s.match(/^(.+),([^,]*)$/);
        if (m && !/^WIFI:/i.test(s.trim()) || (m && /^WIFI:.*;$/.test(m[1].trim()))) { text = m[1].trim(); label = m[2].trim(); }
        list.push({ text, label });
      });
      return list.slice(0, 200);
    }

    function qrModules(text) {
      const q = qrcode(0, ecc.sel.value);
      q.addData(text);
      q.make();
      return q;
    }

    function build() {
      out.textContent = '';
      state.items = parseItems();
      state.pages = [];
      if (!state.items.length) { info.textContent = '写点内容，每行一张。'; return; }
      const [cols, rows] = grid.sel.value.split('x').map(Number);
      state.cols = cols; state.rows = rows;
      const S = 4;                              /* 1 mm = 4 px → A4 840×1188 */
      const mm = v => Math.round(v * S);
      const W = mm(210), H = mm(297), M = mm(8), GAP = mm(4);
      const cellW = (W - M * 2 - GAP * (cols - 1)) / cols;
      const cellH = (H - M * 2 - GAP * (rows - 1)) / rows;
      const per = cols * rows;
      const pages = [];
      for (let i = 0; i < state.items.length; i += per) pages.push(state.items.slice(i, i + per));
      const drawn = [];
      pages.forEach((pageItems, pi) => {
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        pageItems.forEach((it, i) => {
          const c = i % cols, r = Math.floor(i / cols);
          const x = M + c * (cellW + GAP), y = M + r * (cellH + GAP);
          const labH = cLab.checked && it.label ? Math.round(cellH * 0.14) : 0;
          const boxSize = Math.min(cellW, cellH - labH) - mm(2);
          let q = null;
          try { q = qrModules(it.text); } catch (e) { q = null; }
          if (q) {
            const n = q.getModuleCount();
            const px = Math.max(1, Math.floor(boxSize / (n + 2)));
            const orgX = x + (cellW - px * n) / 2;
            const orgY = y + (cellH - labH - px * n) / 2;
            ctx.fillStyle = '#000000';
            for (let rr = 0; rr < n; rr++) {
              for (let cc = 0; cc < n; cc++) {
                if (q.isDark(rr, cc)) ctx.fillRect(Math.round(orgX + cc * px), Math.round(orgY + rr * px), px, px);
              }
            }
          } else {
            ctx.strokeStyle = '#d0664f';
            ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - labH - 4);
          }
          if (labH) {
            const fs = Math.max(9, Math.round(labH * 0.62));
            ctx.fillStyle = '#1b1917';
            ctx.font = '500 ' + fs + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            let t = it.label;
            while (t.length > 2 && ctx.measureText(t).width > cellW - mm(2)) t = t.slice(0, -1);
            if (t !== it.label) t = t.slice(0, -1) + '…';
            ctx.fillText(t, x + cellW / 2, y + cellH - labH / 2, cellW - mm(2));
          }
        });
        cv.style.width = '100%';
        cv.style.height = 'auto';
        cv.style.borderRadius = '10px';
        cv.style.boxShadow = '0 1px 3px rgba(0,0,0,.14), 0 10px 26px rgba(0,0,0,.07)';
        cv.style.background = '#fff';
        drawn.push(cv);
        /* 预览里的 code 也要能单独下 */
        const item = el('div');
        item.append(cv);
        const bar = el('div', 'btns');
        bar.append(el('span', 'note', '第 ' + (pi + 1) + ' / ' + pages.length + ' 页 · ' + pageItems.length + ' 张'),
          btn('下载本页 PNG', () => cv.toBlob(b => saveBlob('二维码-' + (pi + 1) + '.png', b, 'image/png')), 'ghost'));
        item.append(bar);
        out.append(item);
      });
      state.pages = drawn;
      info.textContent = state.items.length + ' 张 · ' + pages.length + ' 页 · 每页 ' + cols + '×' + rows
        + ' · A4 纵向 210×297 mm（预览按屏幕宽度缩，导出是 840×1188 = 150 dpi 够打印）';
    }

    function zipAll() {
      if (!state.items.length) return;
      const files = [];
      const index = ['序号,内容,标签'];
      state.items.forEach((it, i) => {
        let q;
        try { q = qrModules(it.text); } catch (e) { return; }
        const n = q.getModuleCount();
        const px = 12, mg = 2;
        const size = (n + mg * 2) * px;
        const cv = document.createElement('canvas');
        cv.width = size; cv.height = size;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#000';
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
          if (q.isDark(r, c)) ctx.fillRect((c + mg) * px, (r + mg) * px, px, px);
        }
        const url = cv.toDataURL('image/png');
        const bin = atob(url.split(',')[1]);
        const u8 = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
        files.push({ name: 'qr-' + String(i + 1).padStart(3, '0') + '.png', data: u8 });
        index.push([String(i + 1), it.text, it.label].map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(','));
      });
      files.push({ name: '清单.csv', data: new TextEncoder().encode('\ufeff' + index.join('\n')) });
      saveBlob('二维码-' + state.items.length + '张.zip', zipStore(files), 'application/zip');
    }

    src.ta.addEventListener('input', build);
    [grid.sel, ecc.sel].forEach(s => s.addEventListener('change', build));
    cLab.addEventListener('change', build);
    root.append(src, row(grid, ecc, lLab), btns(btn('重新排版', build, 'primary'), btn('打包下载全部 PNG（zip）', zipAll, 'ghost')), info, out,
      note('码本身还是「二维码生成」那套编码器（MIT，离线可用）。标签会自动截断到格子宽度，要印长名字就把排版调稀一点。<br>'
        + '整页 PNG 是 840×1188（150 dpi），插进 Word 一页一张、打印预览里设「无边距」就对得上 A4；要更高的印刷精度用 zip 里的单张 PNG（每张 12 px/格）。'));
    build();
  }

  TT.add([
    {
      id: 'shp-attr', cat: '数据与格式', icon: '🧾', title: 'SHP 属性查看',
      desc: '读 .shp / .dbf：几何类型、要素数、外包框、字段定义和属性表，中文字段自动认 UTF-8 与 GBK，可导出 CSV。',
      kw: 'shp shapefile dbf 属性表 字段 查看 读取 记录 arcgis qgis 要素 几何 类型 外包框 导出 csv 编码 gbk',
      ui: shpAttrUI
    },
    {
      id: 'csv-query', cat: '数据与格式', icon: '🔎', title: 'CSV 快查',
      desc: '拖进 CSV 做筛选、去重、分组统计（求和/平均/最值），出结果表并能导回 CSV，全本地。',
      kw: 'csv 查询 筛选 过滤 去重 分组 统计 求和 平均 计数 excel 表格 filter distinct group',
      ui: csvQueryUI
    },
    {
      id: 'json-schema', cat: '数据与格式', icon: '🧬', title: 'JSON → Schema / Mock',
      desc: '贴一段 JSON，出 draft-07 Schema（自动认 email/日期/uri），或按字段名生成中文假数据。',
      kw: 'json schema mock 假数据 生成 接口 字段 类型 推断 契约 draft-07 faker api 联调',
      ui: jsonSchemaUI
    },
    {
      id: 'qr-sheet', cat: '图片与媒体', icon: '🏷', title: '二维码批量排版',
      desc: '一批内容排成 A4 打印页（4/12/20/30 张可选），码下带标签，整页 PNG 或全部打包 zip。',
      kw: '二维码 批量 排版 打印 a4 标签 贴纸 资产 设备 巡检 二维码贴 一页多码 打包 zip',
      ui: qrSheetUI
    },
    {
      id: 'svg-min', cat: '图片与媒体', icon: '🪶', title: 'SVG 压缩',
      desc: '删注释、metadata 与编辑器私有属性，压缩数字精度和空白，出体积对比与预览，形状不变。',
      kw: 'svg 压缩 瘦身 优化 minify 去注释 metadata inkscape figma illustrator 图标 体积',
      ui: svgMinUI
    },
    {
      id: 'img-exif', cat: '图片与媒体', icon: '🔍', title: '照片元数据清理',
      desc: '读出照片里的机型、拍摄时间、GPS 经纬度，一键删段清理，画质像素零损失。',
      kw: 'exif 元数据 隐私 gps 定位 去信息 拍照时间 机型 清理 图片',
      ui: exifUI
    },
    {
      id: 'img-join', cat: '图片与媒体', icon: '🧩', title: '图片拼接',
      desc: '纵向拼成长图、横向拼对比图、2/3 列网格，自动对齐宽度，可设间距底色。',
      kw: '拼接 长图 聊天记录 对比图 拼图 网格 合并图片 join 截图',
      ui: joinUI
    },
    {
      id: 'img-mosaic', cat: '图片与媒体', icon: '▨', title: '图片打码',
      desc: '框选区域打马赛克 / 模糊 / 纯色盖住，多框、可批量套用到多张图。',
      kw: '打码 马赛克 模糊 隐私 遮挡 涂黑 身份证 手机号 脱敏 mosaic',
      ui: mosaicUI
    },
    {
      id: 'color-css', cat: '图片与媒体', icon: '🎨', title: '配色与 CSS',
      desc: '图片取色、主色板、WCAG 对比度检查，渐变一键出 CSS。',
      kw: '配色 取色 调色板 颜色 渐变 gradient css 对比度 wcag 设计 主色',
      ui: colorUI
    },
    {
      id: 'qr-read', cat: '图片与媒体', icon: '📷', title: '二维码识别',
      desc: '图片或摄像头读二维码，识别网址/WiFi/名片类型，支持粘贴截图。',
      kw: '二维码 识别 扫码 读取 解码 qr decode 摄像头 图片 识别二维码',
      ui: qrReadUI
    },
    {
      id: 'qr-style', cat: '图片与媒体', icon: '◈', title: '二维码美化',
      desc: '圆点/圆角码点、渐变配色、中间加 LOGO，定位角保持方块保证可扫。',
      kw: '二维码 美化 生成 圆点 logo 渐变 艺术码 设计 qr 定制',
      ui: qrStyleUI
    },
    {
      id: 'img-gif', cat: '图片与媒体', icon: '🎞', title: 'GIF 制作',
      desc: '多图合成动图，或从视频按时间段截帧做 GIF，调宽度/帧延时/颜色数。',
      kw: 'gif 动图 表情包 视频转gif 截帧 动图制作 合成 帧 循环',
      ui: gifUI
    },
    {
      id: 'barcode', cat: '编码与加密', icon: '||||', title: '条形码生成',
      desc: 'Code 128、EAN-13、Code 39 三种码制，自动算校验位，导出 300dpi PNG。',
      kw: 'barcode 条形码 条码 code128 ean13 code39 商品码 资产标签 扫码 生成',
      ui: barcodeUI
    },
    {
      id: 'pdf-tool', cat: '数据与格式', icon: '📄', title: 'PDF 工具箱',
      desc: '先看：选中就预览、支持翻页和放大；再改：合并多个 PDF、按页提取或逐页拆分、图片转 PDF、给 PDF 铺文字水印，全在本地跑。',
      kw: 'pdf 合并 merge 拆分 split 提取 页面 图片转pdf 水印 在线 pdf工具',
      ui: pdfToolUI
    },
    {
      id: 'flashcard', cat: '数据与格式', icon: '🃏', title: '学习闪卡',
      desc: 'SM-2 间隔重复背诵，卡片与复习记录存本机，可导出 JSON 换设备。',
      kw: '闪卡 flashcard 背单词 记忆 复习 sm2 间隔重复 卡片 学习 考试',
      ui: flashcardUI
    },
    {
      id: 'img-watermark', cat: '图片与媒体', icon: '💧', title: '图片批量加水印',
      desc: '整批图片加文字或 LOGO 水印，可平铺防盗图、可九宫格定位，导出打包 zip。',
      kw: 'watermark 水印 加水印 logo 批量 平铺 防扩散 版权 图片 打标',
      ui: watermarkUI
    },
    {
      id: 'img-grid', cat: '图片与媒体', icon: '▦', title: '九宫格切图',
      desc: '一张图切成 3×3、2×2、长图 6 段等，批量打包下载，发朋友圈用。',
      kw: '九宫格 切图 切分 分割 grid 朋友圈 长图 拼接 图片 批量',
      ui: gridUI
    },
    {
      id: 'id-photo', cat: '图片与媒体', icon: '🪪', title: '证件照换底与排版',
      desc: '一寸二寸护照等规格裁切，白蓝红底自动换，还能拼成 6 寸相纸排版图。',
      kw: '证件照 一寸 二寸 换底 换背景 白底 蓝底 红底 护照 排版 打印 相纸 照片',
      ui: idPhotoUI
    },
    {
      id: 'signature', cat: '图片与媒体', icon: '✍', title: '手写签名（透明 PNG）',
      desc: '鼠标或手指签个名，导出按墨迹裁边的透明底 PNG，能直接盖到合同上。',
      kw: '签名 手写 电子签 透明 png 签字 画板 手绘 盖章',
      ui: signatureUI
    },
    {
      id: 'kml-gpx', cat: '数据与格式', icon: '🧭', title: 'KML / GPX 互转',
      desc: '导入 KML、GPX 解析出点线面（含长度面积），也能把坐标生成 KML / GPX 文件。',
      kw: 'kml gpx kmz 奥维 谷歌地球 google earth 手簿 轨迹 航点 导出 导入 坐标',
      ui: kmlUI
    },
    {
      id: 'img-resize', cat: '图片与媒体', icon: '🖼', title: '图片压缩与缩放',
      desc: '本地批量压缩、改尺寸、转格式，还能往文件头写 DPI，图片不上传。',
      kw: 'image 图片 压缩 缩放 尺寸 分辨率 dpi jpeg webp png 批量 转换 改大小',
      ui: imgResizeUI
    },
    {
      id: 'qrcode', cat: '图片与媒体', icon: '▩', title: '二维码生成',
      desc: '文本、网址、坐标都能生成二维码，可调容错级别与配色，支持批量与存 PNG。',
      kw: 'qr qrcode 二维码 生成 扫码 网址 名片 批量 图片',
      ui: qrUI
    },
    {
      id: 'json', cat: '数据与格式', icon: '{ }', title: 'JSON 格式化',
      desc: '美化、压缩、校验；顺手看键数、深度和字节点数。',
      kw: 'json format 美化 压缩 校验',
      ui(root) {
        const a = area('JSON', '{"a":1}', 12);
        a.ta.value = '{"name":"小网页集","tools":58,"tags":["工具","离线"],"nested":{"ok":true}}';
        const ind = selectField('缩进', [{ value: '2', label: '2 空格' }, { value: '4', label: '4 空格' }, { value: 'tab', label: 'Tab' }], '2');
        const out = outArea('结果', 12);
        const info = el('div', 'note');
        function parse() {
          return JSON.parse(a.ta.value);
        }
        function pretty() {
          const obj = parse();
          const pad = ind.sel.value === 'tab' ? '\t' : Number(ind.sel.value);
          out.ta.value = JSON.stringify(obj, null, pad);
          let keys = 0, maxDepth = 0;
          (function walk(v, d) {
            maxDepth = Math.max(maxDepth, d);
            if (Array.isArray(v)) v.forEach(x => walk(x, d + 1));
            else if (v && typeof v === 'object') Object.keys(v).forEach(k => { keys++; walk(v[k], d + 1); });
          })(obj, 1);
          info.textContent = '校验通过 · 键 ' + keys + ' 个 · 最大层级 ' + maxDepth + ' · ' + new TextEncoder().encode(JSON.stringify(obj)).length + ' 字节（压缩后）';
        }
        function minify() {
          out.ta.value = JSON.stringify(parse());
        }
        /* 按钮也要兜住解析失败：以前点「美化 / 压缩」遇到坏 JSON 会直接抛异常，页面只报错不提示 */
        function safe(fn) {
          return function () {
            try { fn(); return; } catch (e) {
              out.ta.value = '';
              info.textContent = '不是合法 JSON：' + e.message;
            }
          };
        }
        function run() {
          info.textContent = '';
          try { pretty(); } catch (e) { out.ta.value = ''; info.textContent = '不是合法 JSON：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        ind.sel.addEventListener('change', run);
        root.append(row(ind), a, btns(btn('美化', safe(pretty), 'primary'), btn('压缩', safe(minify)), copyBtn(() => out.ta.value), btn('下载 .json', () => download('data.json', out.ta.value, 'application/json'), 'ghost')), out, info);
        run();
      }
    },
    {
      id: 'json-yaml', cat: '数据与格式', icon: '⇄', title: 'JSON ↔ YAML',
      desc: '两边互相转，常见结构都认（嵌套、数组、引号、数字、布尔）。',
      kw: 'yaml json yml 转换',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2y', label: 'JSON → YAML' }, { value: 'y2j', label: 'YAML → JSON' }], 'j2y');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"小网页集\",\"tools\":53,\"tags\":[\"工具\",\"离线\"]}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2y') {
              out.ta.value = yamlDump(JSON.parse(a.ta.value)).replace(/^\n/, '');
            } else {
              out.ta.value = JSON.stringify(yamlParse(a.ta.value), null, 2);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out,
          note('YAML 解析是精简版：覆盖常见的映射、数组、注释、引号与行内数组，复杂的锚点/多文档暂不支持。'));
        run();
      }
    },
    {
      id: 'json-csv', cat: '数据与格式', icon: '▦', title: 'JSON ↔ CSV ↔ Markdown',
      desc: '对象数组、CSV / TSV、Markdown 表格三种表格形式互转，自动取键名当表头。',
      kw: 'csv tsv json excel 表格 markdown md 互转 导出',
      ui(root) {
        const dir = selectField('方向', [
          { value: 'j2c', label: 'JSON 数组 → CSV' },
          { value: 'c2j', label: 'CSV / TSV → JSON' },
          { value: 'j2m', label: 'JSON 数组 → Markdown 表格' },
          { value: 'm2j', label: 'Markdown 表格 → JSON' }
        ], 'j2c');
        const a = area('输入', '[{"a":1,"b":2}] 或 a,b\\n1,2 或 | a | b | 表格', 12);
        const out = outArea('输出', 12);

        /* Markdown 表格：表头 + 分隔行 + 数据行 */
        function mdDump(rows) {
          if (!rows.length) return '';
          const esc = v => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
          const head = rows[0].map(esc);
          const lines = ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |'];
          rows.slice(1).forEach(r => {
            const cells = head.map((_, i) => esc(r[i]));
            lines.push('| ' + cells.join(' | ') + ' |');
          });
          return lines.join('\n');
        }
        function mdParse(text) {
          const rows = [];
          /* 按「没被转义的竖线」切列，转义过的 \| 留在单元格里 */
          const cellSplit = s => {
            const out = [];
            let cur = '';
            for (let i = 0; i < s.length; i++) {
              if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; }
              else if (s[i] === '|') { out.push(cur); cur = ''; }
              else cur += s[i];
            }
            out.push(cur);
            return out;
          };
          text.split(/\r?\n/).forEach(line => {
            let s = line.trim();
            if (!s || s[0] !== '|') return;
            s = s.replace(/^\|/, '').replace(/\|$/, '');
            const cells = cellSplit(s).map(c => c.trim());
            if (cells.every(c => /^:?-{2,}:?$/.test(c))) return;   /* 分隔行 */
            rows.push(cells);
          });
          return rows;
        }
        function tabParse(text) {
          /* 没有逗号但有制表符时当 TSV 读（从 Excel 复制出来的就是这种） */
          return csvParse(text.indexOf(',') < 0 && text.indexOf('\t') >= 0 ? text.replace(/\t/g, ',') : text);
        }
        function rowsToJson(rows) {
          if (!rows.length) throw new Error('没读到数据');
          const head = rows[0];
          return JSON.stringify(rows.slice(1).map(r => {
            const o = {};
            head.forEach((h, i) => {
              const v = r[i];
              o[h] = v != null && v !== '' && !isNaN(v) && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
            });
            return o;
          }), null, 2);
        }

        function run() {
          try {
            const d = dir.sel.value;
            if (d === 'j2c' || d === 'j2m') {
              const arr = JSON.parse(a.ta.value);
              if (!Array.isArray(arr)) throw new Error('需要是数组');
              const keys = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
              const rows = [keys, ...arr.map(o => keys.map(k => o ? o[k] : ''))];
              out.ta.value = d === 'j2c' ? csvDump(rows) : mdDump(rows);
            } else {
              const rows = d === 'c2j' ? tabParse(a.ta.value) : mdParse(a.ta.value);
              out.ta.value = rowsToJson(rows);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out,
          note('Markdown 表格里的 <code>|</code> 会自动转义成 <code>\\|</code>；从 Excel 直接粘过来的是制表符分隔，也能认。'));
        run();
      }
    },
    {
      id: 'json-toml', cat: '数据与格式', icon: '⚙', title: 'JSON ↔ TOML',
      desc: '配置文件的两种写法互换，简单层级够用。',
      kw: 'toml json 配置',
      ui(root) {
        const dir = selectField('方向', [{ value: 'j2t', label: 'JSON → TOML' }, { value: 't2j', label: 'TOML → JSON' }], 'j2t');
        const a = area('输入', '', 12);
        a.ta.value = '{\"name\":\"demo\",\"port\":8080,\"server\":{\"host\":\"0.0.0.0\"}}';
        const out = outArea('输出', 12);
        function run() {
          try {
            if (dir.sel.value === 'j2t') out.ta.value = tomlDump(JSON.parse(a.ta.value));
            else out.ta.value = JSON.stringify(tomlParse(a.ta.value), null, 2);
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'cfg-json', cat: '数据与格式', icon: '⌗', title: 'CFG / INI ↔ JSON',
      desc: '配置文件四种写法一起认：段式 [Server]、扁平 key value、游戏指令、重复键；注释、引号、续行都在。',
      kw: 'cfg ini json 配置 config 转换 section 段 属性 properties 游戏 重复键 key=value',
      ui(root) {
        const dir = selectField('方向', [
          { value: 'c2j', label: 'CFG / INI → JSON' },
          { value: 'j2c', label: 'JSON → CFG / INI' }
        ], 'c2j');
        const typedSel = selectField('值的类型', [
          { value: '1', label: '自动推断（8080 → 数字，false → 布尔）' },
          { value: '0', label: '一律留字符串（保住 0012、+86 这种写法）' }
        ], '1');
        const indSel = selectField('JSON 缩进', [
          { value: '2', label: '2 空格' },
          { value: '4', label: '4 空格' },
          { value: 't', label: 'Tab' },
          { value: '0', label: '压缩成一行' }
        ], '2');
        const a = area('输入', '', 14);
        const out = outArea('输出', 14);
        const diag = el('div');

        const EX_CFG = [
          '; 应用配置（段式 + 扁平 + 重复键混着来）',
          'app_name = "Demo Tool"',
          'version = 1',
          '',
          '[server]',
          'host = 0.0.0.0',
          'port = 8080',
          'timeout = 30.5',
          'debug = false',
          'tags = a,b,c',
          '',
          '[server.tls]',
          'enabled = true',
          'cert = "C:\\temp\\a.pem"',
          '',
          '[client]',
          'theme = dark          ; 行尾注释',
          'color = #4f8cff       ; 井号在值里，不是注释',
          'nick = 0012',
          '',
          '[plugin]',
          'addons = author',
          'addons = backup',
          'enable_debug'
        ].join('\n');

        const EX_JSON = JSON.stringify({
          app_name: 'Demo Tool',
          version: 1,
          server: {
            host: '0.0.0.0', port: 8080, timeout: 30.5, debug: false,
            tags: ['a', 'b', 'c'],
            tls: { enabled: true, cert: 'C:\\temp\\a.pem' }
          },
          client: { theme: 'dark', color: '#4f8cff', nick: '0012' },
          plugin: { addons: ['author', 'backup'], enable_debug: true }
        }, null, 2);

        const countLeaves = (o) => {
          let n = 0;
          (function w(x) {
            Object.keys(x).forEach(k => {
              const v = x[k];
              if (v && typeof v === 'object' && !Array.isArray(v)) w(v);
              else n++;
            });
          })(o);
          return n;
        };

        function run() {
          diag.textContent = '';
          try {
            if (dir.sel.value === 'c2j') {
              const r = cfgParse(a.ta.value, { typed: typedSel.sel.value === '1' });
              const sp = indSel.sel.value === 't' ? '\t' : indSel.sel.value === '0' ? 0 : Number(indSel.sel.value);
              out.ta.value = JSON.stringify(r.obj, null, sp);
              diag.append(note('读成 ' + countLeaves(r.obj) + ' 个键'
                + (r.warns.length
                  ? '，<b>' + r.warns.length + ' 条要留意</b>：<br>' + r.warns.slice(0, 12).join('<br>')
                    + (r.warns.length > 12 ? '<br>…另 ' + (r.warns.length - 12) + ' 条' : '')
                  : '，没有异常。')));
            } else {
              const obj = JSON.parse(a.ta.value);
              if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
                throw new Error('顶层得是 JSON 对象 { }，数组或单个值没地方放段名');
              }
              out.ta.value = cfgDump(obj);
              diag.append(note('顶层标量写在第一个 [段] 之前（写段后面就会被读进那个段），'
                + '嵌套对象按 [父.子] 展开，数组写成重复键，含空格或 = ; # [ ] 的值自动加引号。'));
            }
          } catch (e) {
            out.ta.value = '转换失败：' + (e.message || e);
          }
        }

        function fillSample() {
          a.ta.value = dir.sel.value === 'c2j' ? EX_CFG : EX_JSON;
        }

        let dirty = false;
        function sync() {
          const j2c = dir.sel.value === 'j2c';
          indSel.sel.parentElement.style.display = j2c ? 'none' : '';
          typedSel.sel.parentElement.style.display = j2c ? 'none' : '';
          run();
        }
        a.ta.addEventListener('input', () => { dirty = true; run(); });
        dir.sel.addEventListener('change', () => { if (!dirty) fillSample(); sync(); });
        typedSel.sel.addEventListener('change', run);
        indSel.sel.addEventListener('change', run);
        fillSample();
        root.append(row(dir, typedSel, indSel), a,
          btns(copyBtn(() => out.ta.value),
            btn('换个示例', function () { dirty = false; fillSample(); run(); }, 'ghost')),
          out, diag,
          note('写法对应：<code>[a.b]</code> 默认拆成 <code>{"a":{"b":}}</code>；同名键出现两次合成数组（不丢数据）；'
            + '裸指令（一行只有键名）按 <code>true</code> 处理。<br>'
            + '注释：行首 <code>;</code> <code>#</code> <code>//</code> 整行忽略，行尾 <code>;</code> 也忽略；'
            + '<b><code>#</code> 和 <code>//</code> 只在行首才算注释</b>，所以 <code>color = #ff0000</code>、'
            + '<code>url = http://a//b</code> 不会被啃掉。<br>'
            + '值只解 <code>\\"</code> 和 <code>\\\\</code>：<code>"C:\\temp"</code> 里的 <code>\\t</code> 是目录名，不是制表符。<br>'
            + '不转的数字写法：前导零 <code>0012</code>、<code>+86</code>、<code>0x1F</code> 一律留字符串——它们多是编号，转成数字就丢格式了。'));
        sync();
      }
    },
    {
      id: 'xml', cat: '数据与格式', icon: '</>', title: 'XML 格式化',
      desc: '缩进美化、压缩成一行。',
      kw: 'xml format 美化',
      ui(root) {
        const a = area('XML', '<a><b>1</b></a>', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('结果', 10);
        function run() {
          /* 以前这里把异常静默吞掉：非法 XML 只是结果框空白，看不出为什么，现在把原因写出来 */
          try { out.ta.value = xmlFormat(a.ta.value); }
          catch (e) { out.ta.value = '格式化失败：' + (e.message || e); }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('美化', run, 'primary'), btn('压缩', () => {
          try { xmlFormat(a.ta.value); } catch (e) { out.ta.value = '格式化失败：' + (e.message || e); return; }
          out.ta.value = a.ta.value.replace(/>\s+</g, '><').trim();
        }), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'xml-json', cat: '数据与格式', icon: '↔', title: 'XML ↔ JSON',
      desc: '属性变 @key，文本变 #text，同名子节点自动变数组。',
      kw: 'xml json',
      ui(root) {
        const dir = selectField('方向', [{ value: 'x2j', label: 'XML → JSON' }, { value: 'j2x', label: 'JSON → XML（简单结构）' }], 'x2j');
        const a = area('输入', '', 10);
        a.ta.value = '<root><item id="1">A</item><item id="2">B</item></root>';
        const out = outArea('输出', 10);
        function run() {
          try {
            if (dir.sel.value === 'x2j') {
              const doc = new DOMParser().parseFromString(a.ta.value, 'application/xml');
              if (doc.querySelector('parsererror')) throw new Error('XML 语法有错');
              const rootEl = doc.documentElement;
              out.ta.value = JSON.stringify({ [rootEl.tagName]: xmlToJson(rootEl) }, null, 2);
            } else {
              const obj = JSON.parse(a.ta.value);
              const key = Object.keys(obj)[0];
              const walk = (name, v) => {
                if (v == null || typeof v !== 'object') return '<' + name + '>' + (v == null ? '' : v) + '</' + name + '>';
                if (Array.isArray(v)) return v.map(x => walk(name, x)).join('');
                const attrs = Object.keys(v).filter(k => k.startsWith('@')).map(k => ' ' + k.slice(1) + '="' + v[k] + '"').join('');
                const kids = Object.keys(v).filter(k => !k.startsWith('@') && k !== '#text').map(k => walk(k, v[k])).join('');
                const text = v['#text'] != null ? v['#text'] : (kids ? '' : '');
                return '<' + name + attrs + '>' + text + kids + '</' + name + '>';
              };
              out.ta.value = '<?xml version="1.0" encoding="UTF-8"?>\n' + walk(key, obj[key]);
            }
          } catch (e) {
            out.ta.value = '转换失败：' + e.message;
          }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'md-html', cat: '数据与格式', icon: 'M↓', title: 'Markdown ↔ HTML',
      desc: '标题、列表、链接、图片、粗斜体、代码块、引用，够日常写东西。',
      kw: 'markdown html md',
      ui(root) {
        const dir = selectField('方向', [{ value: 'm2h', label: 'Markdown → HTML' }, { value: 'h2m', label: 'HTML → Markdown' }], 'm2h');
        const a = area('输入', '# 标题\n\n- 一\n- 二', 12);
        a.ta.value = '# 标题\n\n- 一\n- 二\n\n**粗体** 和 [链接](https://example.com)';
        const out = outArea('输出', 12);
        function run() {
          try {
            out.ta.value = dir.sel.value === 'm2h' ? mdToHtml(a.ta.value) : htmlToMd(a.ta.value);
          } catch (e) { out.ta.value = '转换失败：' + e.message; }
        }
        a.ta.addEventListener('input', run);
        dir.sel.addEventListener('change', run);
        root.append(row(dir), a, btns(copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'sql', cat: '数据与格式', icon: '🗄', title: 'SQL 格式化',
      desc: '按关键字断行、关键字大写，长 SQL 一眼看清结构。',
      kw: 'sql format 美化',
      ui(root) {
        const a = area('SQL', 'select a,b from t where a=1 and b=2 order by a desc', 10);
        a.ta.value = 'select a,b from t where a=1 and b=2 order by a desc';
        const out = outArea('结果', 12);
        function run() {
          try { out.ta.value = sqlFormat(a.ta.value); } catch (e) { out.ta.value = ''; }
        }
        a.ta.addEventListener('input', run);
        root.append(a, btns(btn('格式化', run, 'primary'), copyBtn(() => out.ta.value)), out);
        run();
      }
    },
    {
      id: 'cron', cat: '数据与格式', icon: '⏱', title: 'Cron 表达式',
      desc: '把 5 段 cron 翻译成人话，并算出接下来几次触发时间。',
      kw: 'cron 定时 表达式',
      ui(root) {
        const inp = textField('Cron', '*/5 * * * *', '*/5 * * * *');
        const out = el('div');
        function run() {
          out.textContent = '';
          try {
            const lines = describeCron(inp.input.value);
            out.append(table(['字段', '值', '含义'], lines.map(l => [l[0], l[1], l[2]]), [1, 2]));
            const next = nextRuns(inp.input.value, 5);
            if (next.length) {
              out.append(table(['接下来触发'], next.map(d => [d.toLocaleString('zh-CN')]), [0]));
            }
          } catch (e) {
            out.append(note('表达式不对：' + e.message));
          }
        }
        inp.input.addEventListener('input', run);
        root.append(inp, btns(btn('解析', run, 'primary')), out,
          note('按本机时区计算。仅支持 5 段（分 时 日 月 周），带秒的 6 段表达式请去掉第一段。'));
        run();
      }
    }
  ]);
})();
