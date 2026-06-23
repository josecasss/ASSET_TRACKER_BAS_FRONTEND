sap.ui.define([
    'sap/ui/core/mvc/ControllerExtension',
    'sap/ui/export/Spreadsheet',
    'sap/m/MessageBox',
    'sap/m/MessageToast',
    'sap/ui/core/Fragment'
], function (ControllerExtension, Spreadsheet, MessageBox, MessageToast, Fragment) {
    'use strict';

    return ControllerExtension.extend('assettracker.assettracker.ext.controller.AssetUploadHandler', {

        // Called by FE framework on init
        override: {
            onInit: function () {
                this._sActionPath = "/Asset/com.sap.gateway.srvd.zui_asset_fc_o4fc.v0001.uploadAssets(...)";
                this._pDialog    = null;
                this._sFileContent = null;
                this._sFileName    = null;
                this._sFileType    = null;
            }
        },

        /**
         * Download Excel template with required column headers.
         * Triggered by 'Download Template' toolbar button.
         */
        downloadTemplate: function () {
            var aColumns = [
                { label: 'Asset Description', property: 'asset_description', type: 'String', width: 40 },
                { label: 'Company Code',       property: 'company_code',      type: 'String', width: 12 },
                { label: 'Main Asset Number',  property: 'main_asset_number', type: 'String', width: 20 },
                { label: 'Asset Sub Number',   property: 'asset_sub_number',  type: 'String', width: 15 },
                { label: 'Cost Center',        property: 'cost_center',       type: 'String', width: 15 },
                { label: 'Inventory Number',   property: 'inventory_number',  type: 'String', width: 20 }
            ];

            var oSettings = {
                workbook: { columns: aColumns },
                dataSource: [{}],
                fileName: 'Asset_Upload_Template.xlsx',
                showProgress: false
            };

            var oSheet = new Spreadsheet(oSettings);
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
         * Open upload dialog.
         * Triggered by 'Upload Assets' toolbar button.
         */
        openUploadDialog: function () {
            var oView = this.base.getView();
            var that  = this;

            if (!this._pDialog) {
                this._pDialog = Fragment.load({
                    id:         oView.getId(),
                    controller: this,
                    name:       'assettracker.assettracker.ext.fragment.AssetUploadDialog'
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        /**
         * Handle file selection — read file as base64.
         */
        onFileChange: function (oEvent) {
            var oFile = oEvent.getParameters().files[0];
            if (!oFile) { return; }

            this._sFileType = oFile.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            this._sFileName = oFile.name;

            var oFileReader = new FileReader();
            oFileReader.onload = function (oLoadEvent) {
                // Strip 'data:<mime>;base64,' prefix
                this._sFileContent = oLoadEvent.target.result.split(',')[1];
            }.bind(this);
            oFileReader.readAsDataURL(oFile);
        },

        /**
         * Execute OData upload action with file content.
         */
        onUploadPress: function () {
            var that = this;

            if (!this._sFileContent) {
                MessageBox.error('Please select an Excel (.xlsx) file first.');
                return;
            }

            var oModel = this.base.getModel();
            var oCtx   = oModel.bindContext(this._sActionPath);

            oCtx.setParameter('mime_type',    this._sFileType);
            oCtx.setParameter('file_name',    this._sFileName);
            oCtx.setParameter('file_content', this._sFileContent);

            oCtx.execute()
                .then(function () {
                    MessageToast.show('Upload completed successfully');
                    that._closeAndReset();
                    that.base.getExtensionAPI().refresh();
                })
                .catch(function (oError) {
                    var sMsg = (oError.error && oError.error.message) || oError.message || 'Upload failed';
                    MessageBox.error(sMsg);
                    that._closeAndReset();
                });
        },

        onCancelUpload: function () {
            this._closeAndReset();
        },

        _closeAndReset: function () {
            var oView = this.base.getView();
            if (this._pDialog) {
                this._pDialog.then(function (oDialog) {
                    oDialog.close();
                });
            }
            // Clear file uploader control
            var oUploader = Fragment.byId(oView.getId(), 'idFileUpload');
            if (oUploader) { oUploader.clear(); }
            this._sFileContent = null;
            this._sFileName    = null;
            this._sFileType    = null;
        }
    });
});
