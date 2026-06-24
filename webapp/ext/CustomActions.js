sap.ui.define([
    'sap/ui/export/Spreadsheet',
    'sap/m/MessageBox',
    'sap/m/MessageToast',
    'sap/ui/core/Fragment',
    'sap/ui/core/Element'
], function (Spreadsheet, MessageBox, MessageToast, Fragment, UIElement) {
    'use strict';

    var _pDialog      = null;
    var _oModel       = null;
    var _sFileContent = null;
    var _sFileName    = null;
    var _sFileType    = null;

    var _sActionPath = '/Asset/com.sap.gateway.srvd.zui_asset_fc_o4fc.v0001.uploadAssets(...)';

    function _resolveModel(oContext, aSelectedContexts) {
        if (oContext && typeof oContext.getModel === 'function') {
            return oContext.getModel();
        }
        if (aSelectedContexts && aSelectedContexts.length > 0) {
            return aSelectedContexts[0].getModel();
        }
        var oFound = null;
        UIElement.registry.filter(function (oElem) {
            if (!oFound) {
                try {
                    var oM = oElem.getModel && oElem.getModel();
                    if (oM && oM.isA && oM.isA('sap.ui.model.odata.v4.ODataModel')) {
                        oFound = oM;
                    }
                } catch (e) { /* skip */ }
            }
        });
        return oFound;
    }

    var oHandler = {

        downloadTemplate: function (oContext, aSelectedContexts) {
            var aColumns = [
                { label: 'Asset Description', property: 'asset_description', type: 'String', width: 40 },
                { label: 'Company Code',       property: 'company_code',      type: 'String', width: 12 },
                { label: 'Main Asset Number',  property: 'main_asset_number', type: 'String', width: 20 },
                { label: 'Asset Sub Number',   property: 'asset_sub_number',  type: 'String', width: 15 },
                { label: 'Cost Center',        property: 'cost_center',       type: 'String', width: 15 },
                { label: 'Inventory Number',   property: 'inventory_number',  type: 'String', width: 20 }
            ];

            var oSheet = new Spreadsheet({
                workbook:     { columns: aColumns },
                dataSource:   [{}],
                fileName:     'Asset_Upload_Template.xlsx',
                showProgress: false
            });

            oSheet.build()
                .then(function () { MessageToast.show('Template downloaded successfully'); })
                .catch(function (oError) { MessageBox.error('Error generating template: ' + oError.message); })
                .finally(function () { oSheet.destroy(); });
        },

        openUploadDialog: function (oContext, aSelectedContexts) {
            _oModel = _resolveModel(oContext, aSelectedContexts);

            if (!_pDialog) {
                _pDialog = Fragment.load({
                    name:       'assettracker.assettracker.ext.fragment.AssetUploadDialog',
                    controller: oHandler
                });
            }

            _pDialog.then(function (oDialog) { oDialog.open(); });
        },

        onFileChange: function (oEvent) {
            var oFile = oEvent.getParameters().files[0];
            if (!oFile) { return; }

            _sFileType = oFile.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            _sFileName  = oFile.name;

            var oReader = new FileReader();
            oReader.onload = function (oE) {
                _sFileContent = oE.target.result.split(',')[1];
            };
            oReader.readAsDataURL(oFile);
        },

        onUploadPress: function () {
            if (!_sFileContent) {
                MessageBox.error('Please select an Excel (.xlsx) file first.');
                return;
            }

            if (!_oModel) {
                _oModel = _resolveModel(null, null);
            }

            if (!_oModel) {
                MessageBox.error('OData model not found. Please refresh the page and try again.');
                return;
            }

            var oModel = _oModel;
            var oCtx   = oModel.bindContext(_sActionPath);
            oCtx.setParameter('mime_type',    _sFileType);
            oCtx.setParameter('file_name',    _sFileName);
            oCtx.setParameter('file_content', _sFileContent);

            oCtx.execute()
                .then(function () {
                    _closeAndReset();
                    // Refresh the entity set so new assets appear in the list
                    oModel.refresh();
                    MessageToast.show('Upload completed successfully. List refreshed.');
                })
                .catch(function (oError) {
                    var sMsg = (oError.error && oError.error.message) || oError.message || 'Upload failed';
                    MessageBox.error(sMsg);
                    _closeAndReset();
                });
        },

        onCancelUpload: function () {
            _closeAndReset();
        }
    };

    function _closeAndReset() {
        if (_pDialog) {
            _pDialog.then(function (oDialog) { oDialog.destroy(); });
            _pDialog = null;
        }
        _sFileContent = null;
        _sFileName    = null;
        _sFileType    = null;
    }

    return oHandler;
});
