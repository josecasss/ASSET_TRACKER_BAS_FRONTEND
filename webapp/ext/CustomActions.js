sap.ui.define([
    'sap/ui/export/Spreadsheet',
    'sap/m/MessageBox',
    'sap/m/MessageToast',
    'sap/ui/core/Fragment'
], function (Spreadsheet, MessageBox, MessageToast, Fragment) {
    'use strict';

    // Module-level state (single dialog instance per session)
    var _pDialog      = null;
    var _oModel       = null;
    var _sFileContent = null;
    var _sFileName    = null;
    var _sFileType    = null;

    var _sActionPath = '/Asset/com.sap.gateway.srvd.zui_asset_fc_o4fc.v0001.uploadAssets(...)';

    var oHandler = {

        /**
         * Press handler: 'Download Template' toolbar button.
         * Generates xlsx template with required column headers on the frontend.
         * @param {sap.ui.model.odata.v4.Context} oContext binding context (may be null for collection action)
         */
        downloadTemplate: function (oContext) {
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
                .then(function () {
                    MessageToast.show('Template downloaded successfully');
                })
                .catch(function (oError) {
                    MessageBox.error('Error generating template: ' + oError.message);
                })
                .finally(function () {
                    oSheet.destroy();
                });
        },

        /**
         * Press handler: 'Upload Assets' toolbar button.
         * Opens the file upload dialog.
         * @param {sap.ui.model.odata.v4.Context} oContext binding context
         */
        openUploadDialog: function (oContext) {
            // Store model reference for OData action call later
            if (oContext) {
                _oModel = oContext.getModel();
            }

            if (!_pDialog) {
                _pDialog = Fragment.load({
                    name:       'assettracker.assettracker.ext.fragment.AssetUploadDialog',
                    controller: oHandler   // plain module as fragment controller
                });
            }

            _pDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        /**
         * FileUploader change event: read file as base64.
         */
        onFileChange: function (oEvent) {
            var oFile = oEvent.getParameters().files[0];
            if (!oFile) { return; }

            _sFileType = oFile.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            _sFileName  = oFile.name;

            var oReader = new FileReader();
            oReader.onload = function (oE) {
                // Strip 'data:<mime>;base64,' prefix — keep only base64 payload
                _sFileContent = oE.target.result.split(',')[1];
            };
            oReader.readAsDataURL(oFile);
        },

        /**
         * Upload button press: call OData static action uploadAssets.
         */
        onUploadPress: function () {
            if (!_sFileContent) {
                MessageBox.error('Please select an Excel (.xlsx) file first.');
                return;
            }

            if (!_oModel) {
                MessageBox.error('OData model not available. Close and reopen the dialog.');
                return;
            }

            var oCtx = _oModel.bindContext(_sActionPath);
            oCtx.setParameter('mime_type',    _sFileType);
            oCtx.setParameter('file_name',    _sFileName);
            oCtx.setParameter('file_content', _sFileContent);

            oCtx.execute()
                .then(function () {
                    MessageToast.show('Upload completed. Check messages for details.');
                    _closeAndReset();
                })
                .catch(function (oError) {
                    var sMsg = (oError.error && oError.error.message) || oError.message || 'Upload failed';
                    MessageBox.error(sMsg);
                    _closeAndReset();
                });
        },

        /**
         * Cancel button press: close dialog and reset state.
         */
        onCancelUpload: function () {
            _closeAndReset();
        }
    };

    function _closeAndReset() {
        if (_pDialog) {
            _pDialog.then(function (oDialog) {
                oDialog.destroy();   // destroy = fresh state on next open
            });
            _pDialog = null;         // recreate on next openUploadDialog call
        }
        _sFileContent = null;
        _sFileName    = null;
        _sFileType    = null;
    }

    return oHandler;
});
